'use strict';
import * as fs from 'fs';
import { connect } from 'ubus';
import { cursor } from 'uci';
import { discover_wans } from './wan.uc';
import { query_wireless } from './wifi.uc';

const ACTION = ARGV[0] || 'get';
const bus = connect();
const cfg = cursor();

function respond(obj) {
	print(sprintf('%J\n', obj));
	exit(0);
}

function call(obj, method, args) {
	try {
		return bus.call(obj, method, args ?? {}) ?? {};
	} catch (e) {
		return {};
	}
}

function parse(s) {
	try {
		return json(s);
	} catch (e) {
		return null;
	}
}

function command(cmd) {
	let p = fs.popen(cmd, 'r');
	if (p == null)
		return '';
	let out = '';
	while (true) {
		let chunk = p.read(65536);
		if (chunk == null) {
			if (fs.error() == 'Interrupted system call')
				continue;
			break;
		}
		if (!length(chunk))
			break;
		out += chunk;
		if (length(out) > 1048576)
			break;
	}
	p.close();
	return out;
}

function valid_ipv4(ip) {
	if (type(ip) != 'string')
		return false;
	let s = trim(ip);
	let m = match(s, /^([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})$/);
	if (!m)
		return false;
	for (let i = 1; i <= 4; i++) {
		let n = +m[i];
		if (n < 0 || n > 255 || (length(m[i]) > 1 && substr(m[i], 0, 1) == '0'))
			return false;
	}
	let o0 = +m[1];
	if (o0 == 0 || o0 == 127 || o0 >= 224)
		return false;
	return true;
}

function read_stdin_json() {
	try {
		if (fs.stdin && !fs.stdin.isatty()) {
			let raw = fs.stdin.read(4096);
			if (raw && length(trim(raw)))
				return parse(raw);
		}
	} catch (e) {}
	return null;
}

function get_lan_info() {
	let st = call('network.interface.lan', 'status');
	let dev = (type(st?.l3_device) == 'string' && length(st.l3_device)) ? st.l3_device : 'br-lan';
	let ip = st?.['ipv4-address']?.[0]?.address ?? null;
	if (!valid_ipv4(ip)) {
		let raw = cfg.get('network', 'lan', 'ipaddr');
		if (type(raw) == 'array' && length(raw))
			raw = raw[0];
		if (type(raw) == 'string') {
			let p = split(trim(raw), '/')[0];
			if (valid_ipv4(p))
				ip = p;
		}
	}
	return { dev, ip };
}

function ensure_ssh_pubkey() {
	let pub = fs.readfile('/root/.ssh/id_ed25519.pub');
	if (pub && length(trim(pub)))
		return trim(pub);
	let rsa = fs.readfile('/root/.ssh/id_rsa.pub');
	if (rsa && length(trim(rsa)))
		return trim(rsa);
	if (fs.access('/usr/bin/ssh-keygen', 'x')) {
		system('mkdir -p /root/.ssh && chmod 700 /root/.ssh && /usr/bin/ssh-keygen -t ed25519 -N "" -f /root/.ssh/id_ed25519 >/dev/null 2>&1');
		pub = fs.readfile('/root/.ssh/id_ed25519.pub');
		if (pub && length(trim(pub)))
			return trim(pub);
	}
	return null;
}

function find_ssh_bin() {
	if (fs.access('/usr/bin/ssh', 'x'))
		return '/usr/bin/ssh';
	if (fs.access('/usr/libexec/ssh-openssh', 'x'))
		return '/usr/libexec/ssh-openssh';
	return null;
}

function find_ssh_key() {
	if (fs.access('/root/.ssh/id_ed25519', 'r'))
		return '/root/.ssh/id_ed25519';
	if (fs.access('/root/.ssh/id_rsa', 'r'))
		return '/root/.ssh/id_rsa';
	return null;
}

const REMOTE_PROBE_SH =
	'printf "HOST\\t%s\\n" "$(cat /proc/sys/kernel/hostname 2>/dev/null)";' +
	'printf "MODEL\\t%s\\n" "$(cat /tmp/sysinfo/model 2>/dev/null)";' +
	'printf "UPTIME\\t%s\\n" "$(cut -d. -f1 /proc/uptime 2>/dev/null)";' +
	'pidof relayd >/dev/null 2>&1 && printf "RELAYD\\t1\\n" || printf "RELAYD\\t0\\n";' +
	'for a in /sys/class/net/*/address; do [ -r "$a" ] && printf "MAC\\t%s\\n" "$(cat "$a" 2>/dev/null)"; done;' +
	'for d in /sys/class/net/br-lan/brif/*; do [ -r "$d/port_no" ] && printf "BPORT\\t%d\\t%s\\n" "$(cat "$d/port_no" 2>/dev/null)" "$(basename "$d")"; done;' +
	'brctl showmacs br-lan 2>/dev/null | awk "\\$3==\\"no\\" { printf \\"BMAC\\t%d\\t%s\\n\\", \\$1, tolower(\\$2) }";' +
	'for d in $(iwinfo 2>/dev/null | awk "/ESSID:/{print \\$1}"); do ' +
	'info=$(iwinfo "$d" info 2>/dev/null);' +
	'ssid=$(printf "%s\\n" "$info" | sed -n "s/.*ESSID: \\"\\(.*\\)\\"/\\1/p" | head -n1);' +
	'mode=$(printf "%s\\n" "$info" | sed -n "s/.*Mode: \\([^ ]*\\).*/\\1/p" | head -n1);' +
	'bssid=$(printf "%s\\n" "$info" | sed -n "s/.*Access Point: \\([0-9A-Fa-f:]*\\).*/\\1/p" | head -n1);' +
	'ch=$(printf "%s\\n" "$info" | sed -n "s/.*Channel: \\([0-9]*\\).*/\\1/p" | head -n1);' +
	'freq=$(printf "%s\\n" "$info" | sed -n "s/.*(\\([0-9.]*\\) GHz).*/\\1/p" | head -n1);' +
	'ht=$(printf "%s\\n" "$info" | sed -n "s/.*HT Mode: \\([^ ]*\\).*/\\1/p" | head -n1);' +
	'printf "IFACE\\t%s\\t%s\\t%s\\t%s\\t%s\\t%s\\t%s\\n" "$d" "$ssid" "$mode" "$ch" "$freq" "$ht" "$bssid";' +
	'iwinfo "$d" assoclist 2>/dev/null | awk -v dev="$d" "' +
	'/^[0-9A-Fa-f]{2}(:[0-9A-Fa-f]{2}){5}/ { mac=tolower(\\$1); sig=\\$2; next } ' +
	'/RX:/ { rx=\\$2; next } ' +
	'/TX:/ { tx=\\$2; printf \\"STA\\\\t%s\\\\t%s\\\\t%s\\\\t%s\\\\t%s\\\\n\\", dev, mac, sig, rx, tx }";' +
	'done';

function freq_to_band(freq_str, ch_num) {
	let f = +freq_str;
	if (f >= 5.9) return '6 GHz';
	if (f >= 4.9) return '5 GHz';
	if (f >= 2.0) return '2.4 GHz';
	if (ch_num > 14) return '5 GHz';
	if (ch_num > 0) return '2.4 GHz';
	return 'Wi-Fi';
}

function parse_ap_probe(raw, mac_lookup) {
	let res = {
		hostname: null,
		model: null,
		uptime: null,
		has_relayd: false,
		sta_bssids: [],
		macs: [],
		bports: {},
		bmacs: [],
		ifaces: {},
		radios: []
	};
	if (!raw || !length(trim(raw)))
		return null;
	let got_any = false;
	let seen_own = {};
	for (let line in split(raw, '\n')) {
		let p = split(line, '\t');
		if (!length(p)) continue;
		if (p[0] == 'HOST') {
			res.hostname = trim(p[1] ?? '');
			got_any = true;
		} else if (p[0] == 'MODEL') {
			res.model = trim(p[1] ?? '');
		} else if (p[0] == 'UPTIME') {
			let u = +(p[1] ?? '');
			if (u >= 0) res.uptime = u;
		} else if (p[0] == 'RELAYD') {
			res.has_relayd = (trim(p[1] ?? '') == '1');
		} else if (p[0] == 'MAC' && p[1]) {
			let om = lc(trim(p[1]));
			if (match(om, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/) && om != '00:00:00:00:00:00' && !seen_own[om]) {
				seen_own[om] = true;
				push(res.macs, om);
			}
		} else if (p[0] == 'BPORT' && p[1] && p[2]) {
			res.bports['' + (+p[1])] = trim(p[2]);
		} else if (p[0] == 'BMAC' && p[1] && p[2]) {
			let bm = lc(trim(p[2]));
			if (match(bm, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/))
				push(res.bmacs, { port: '' + (+p[1]), mac: bm });
		} else if (p[0] == 'IFACE' && p[1]) {
			got_any = true;
			let dev = trim(p[1]);
			let ssid = trim(p[2] ?? '');
			let mode = trim(p[3] ?? '');
			let ch = +(p[4] ?? 0);
			let freq = trim(p[5] ?? '');
			let ht = trim(p[6] ?? '');
			let bssid = lc(trim(p[7] ?? ''));
			if (lc(mode) == 'client' && match(bssid, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/))
				push(res.sta_bssids, bssid);
			if (lc(mode) != 'client' && match(bssid, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/) && !seen_own[bssid]) {
				seen_own[bssid] = true;
				push(res.macs, bssid);
			}
			res.ifaces[dev] = {
				device: dev,
				ssid: ssid || dev,
				mode: mode || 'Master',
				channel: ch > 0 ? ch : null,
				freq: freq || null,
				band: freq_to_band(freq, ch),
				width: ht || null,
				clients: []
			};
		} else if (p[0] == 'STA' && p[1] && p[2]) {
			let dev = trim(p[1]);
			let mac = lc(trim(p[2]));
			let sig = +(p[3] ?? 0);
			let rx_m = +(p[4] ?? 0);
			let tx_m = +(p[5] ?? 0);
			if (res.ifaces[dev]) {
				let info = mac_lookup[mac] ?? {};
				push(res.ifaces[dev].clients, {
					mac: mac,
					name: info.name ?? mac,
					ip: info.ip ?? null,
					signal: sig < 0 ? sig : null,
					rx_rate: rx_m > 0 ? rx_m : null,
					tx_rate: tx_m > 0 ? tx_m : null,
					rx: info.rx ?? null,
					tx: info.tx ?? null,
					blocked: !!info.blocked
				});
			}
		}
	}
	if (!got_any)
		return null;

	// Group Master/AP interfaces by band + channel into radios
	let by_radio = {};
	for (let dev, inf in res.ifaces) {
		if (lc(inf.mode) == 'client')
			continue;
		let key = inf.band + '|' + (inf.channel ?? '');
		if (!by_radio[key]) {
			by_radio[key] = {
				band: inf.band,
				channel: inf.channel,
				width: inf.width,
				ssids: []
			};
		}
		push(by_radio[key].ssids, {
			device: inf.device,
			ssid: inf.ssid,
			clients: inf.clients
		});
	}
	for (let k, r in by_radio)
		push(res.radios, r);
	sort(res.radios, (a, b) => (a.band > b.band ? 1 : (a.band < b.band ? -1 : 0)));
	return res;
}

function load_configured_aps() {
	let aps = [];
	cfg.foreach('maofan', 'ap', (s) => {
		let ip = type(s.ip) == 'string' ? trim(s.ip) : '';
		if (!valid_ipv4(ip))
			return;
		let lt = type(s.link_type) == 'string' ? lc(trim(s.link_type)) : 'auto';
		if (lt != 'auto' && lt != 'wired' && lt != 'wifi' && lt != 'relayd' && lt != 'mesh')
			lt = 'auto';
		let par = type(s.parent) == 'string' ? trim(s.parent) : 'auto';
		if (par != 'auto' && par != 'gateway' && !valid_ipv4(par))
			par = 'auto';
		push(aps, {
			id: s['.name'],
			ip: ip,
			name: (type(s.name) == 'string' && length(trim(s.name))) ? trim(s.name) : ip,
			parent: par,
			link_type: lt
		});
	});
	return aps;
}

if (ACTION == 'save') {
	let req = read_stdin_json();
	if (type(req) != 'object' || !valid_ipv4(req.ip))
		respond({ ok: false, error: 'Geçerli bir AP IPv4 adresi gerekli' });
	let ip = trim(req.ip);
	let lan = get_lan_info();
	if (lan.ip && ip == lan.ip)
		respond({ ok: false, error: 'Ana yönlendiricinin kendi IP adresi AP olarak eklenemez' });

	let act = (type(req.action) == 'string' && lc(trim(req.action)) == 'delete') ? 'delete' : 'save';
	let sid = 'ap_' + replace(ip, /\./g, '_');

	if (act == 'delete') {
		cfg.delete('maofan', sid);
		if (!cfg.commit('maofan'))
			respond({ ok: false, error: 'AP kaydı silinemedi' });
		respond({ ok: true, action: 'delete', ip: ip });
	}

	let name = type(req.name) == 'string' ? trim(replace(req.name, /[\r\n\t]/g, ' ')) : '';
	if (length(name) > 48)
		name = substr(name, 0, 48);
	if (!length(name))
		name = ip;

	let parent = type(req.parent) == 'string' ? trim(req.parent) : 'auto';
	if (parent != 'auto' && parent != 'gateway' && (!valid_ipv4(parent) || parent == ip))
		parent = 'auto';

	let lt = type(req.link_type) == 'string' ? lc(trim(req.link_type)) : 'auto';
	if (lt != 'auto' && lt != 'wired' && lt != 'wifi' && lt != 'relayd' && lt != 'mesh')
		lt = 'auto';

	cfg.set('maofan', sid, 'ap');
	cfg.set('maofan', sid, 'ip', ip);
	cfg.set('maofan', sid, 'name', name);
	cfg.set('maofan', sid, 'parent', parent);
	cfg.set('maofan', sid, 'link_type', lt);
	if (!cfg.commit('maofan'))
		respond({ ok: false, error: 'AP ayarı kaydedilemedi' });

	respond({ ok: true, action: 'save', ip: ip, name: name, parent: parent, link_type: lt });
}

if (ACTION == 'test') {
	let req = read_stdin_json();
	if (type(req) != 'object' || !valid_ipv4(req.ip))
		respond({ ok: false, error: 'Geçerli bir IPv4 adresi gerekli' });
	let ip = trim(req.ip);
	let ssh = find_ssh_bin();
	if (!ssh)
		respond({ ok: false, error: 'Yönlendiricide openssh-client (ssh) bulunamadı' });
	let key = find_ssh_key();
	let key_arg = key ? (' -i ' + key) : '';
	let out = command(ssh + key_arg + ' -o BatchMode=yes -o ConnectTimeout=3 -o StrictHostKeyChecking=accept-new root@' + ip + " '" + REMOTE_PROBE_SH + "' 2>/dev/null");
	let parsed = parse_ap_probe(out, {});
	if (!parsed)
		respond({ ok: true, reachable: false, error: 'SSH anahtarıyla bağlanılamadı. Eşleştirme komutunu AP üzerinde çalıştırıp tekrar deneyin.' });
	respond({
		ok: true,
		reachable: true,
		hostname: parsed.hostname,
		model: parsed.model,
		uptime: parsed.uptime,
		radios_count: length(parsed.radios)
	});
}

if (ACTION == 'discover') {
	let lan = get_lan_info();
	let configured = {};
	for (let ap in load_configured_aps())
		configured[ap.ip] = true;

	let leases_by_ip = {};
	for (let l in (call('luci-rpc', 'getDHCPLeases').dhcp_leases ?? [])) {
		if (valid_ipv4(l?.ipaddr))
			leases_by_ip[l.ipaddr] = { mac: lc(l.macaddr ?? ''), name: l.hostname ?? null };
	}

	let targets = {};
	for (let line in split(command('ip neigh show 2>/dev/null'), '\n')) {
		let m = match(line, /^([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+) dev ([A-Za-z0-9_.:-]+).*lladdr ([0-9a-fA-F:]{17}).* (REACHABLE|STALE|DELAY|PROBE|PERMANENT)/);
		if (!m || m[2] != lan.dev)
			continue;
		let ip = m[1];
		if (!valid_ipv4(ip) || ip == lan.ip)
			continue;
		targets[ip] = {
			ip: ip,
			mac: leases_by_ip[ip]?.mac ?? lc(m[3]),
			name: leases_by_ip[ip]?.name ?? null
		};
	}

	let tmpdir = '/tmp/maofan-disc-' + time();
	system('mkdir -p ' + tmpdir);
	let ssh = find_ssh_bin();
	let key = find_ssh_key();
	let key_arg = key ? (' -i ' + key) : '';
	let sh_cmds = [];
	let ip_list = keys(targets);
	// Cap discovery scan to 48 hosts so it finishes in ~2 seconds
	if (length(ip_list) > 48)
		ip_list = slice(ip_list, 0, 48);

	for (let idx, ip in ip_list) {
		let f = tmpdir + '/' + idx;
		let probe =
			'( ' +
			'h=0; s=0; hn=""; ' +
			'if curl -skI --connect-timeout 1 --max-time 2 http://' + ip + '/cgi-bin/luci/ 2>/dev/null | grep -qiE "HTTP/.* (200|301|302|403)|luci"; then h=1; fi; ' +
			(ssh ? ('if [ "$h" = "1" ] || true; then hn=$(' + ssh + key_arg + ' -o BatchMode=yes -o ConnectTimeout=1 -o StrictHostKeyChecking=accept-new root@' + ip + ' "cat /proc/sys/kernel/hostname 2>/dev/null" 2>/dev/null); [ -n "$hn" ] && s=1; fi; ') : '') +
			'printf "%s\\t%s\\t%s\\n" "$h" "$s" "$hn" > ' + f + ' ' +
			') &';
		push(sh_cmds, probe);
	}
	if (length(sh_cmds))
		system(join(' ', sh_cmds) + ' wait');

	let candidates = [];
	for (let idx, ip in ip_list) {
		let raw = fs.readfile(tmpdir + '/' + idx);
		if (!raw) continue;
		let parts = split(trim(raw), '\t');
		let has_luci = parts[0] == '1';
		let ssh_ready = parts[1] == '1';
		let ssh_host = trim(parts[2] ?? '');
		if (has_luci || ssh_ready) {
			let t = targets[ip];
			push(candidates, {
				ip: ip,
				mac: t.mac,
				name: (length(ssh_host) ? ssh_host : (t.name ?? ip)),
				has_luci: has_luci,
				ssh_ready: ssh_ready,
				configured: !!configured[ip]
			});
		}
	}
	system('rm -rf ' + tmpdir);
	sort(candidates, (a, b) => (a.ip > b.ip ? 1 : -1));
	respond({
		ok: true,
		candidates: candidates,
		ssh_pubkey: ensure_ssh_pubkey()
	});
}

// Default: ACTION == 'get' (full live topology)
let now = time();
let board = call('system', 'board');
let info = call('system', 'info');
let lan = get_lan_info();
let wan_info = discover_wans(cfg, call);
let gw_radios_raw = query_wireless(call);

// Read latest snapshot rates & device info via lightweight local sources
let custom_devices = {};
cfg.foreach('maofan', 'device', (s) => {
	if (type(s.mac) == 'string') {
		custom_devices[lc(s.mac)] = {
			name: (type(s.name) == 'string' && length(trim(s.name))) ? trim(s.name) : null,
			icon: (type(s.icon) == 'string' && length(trim(s.icon))) ? trim(s.icon) : null
		};
	}
});

let blocked_macs = {};
if (cfg.get('firewall', 'wrtune_block') == 'rule') {
	if (cfg.get('firewall', 'wrtune_block', 'enabled') != '0') {
		let wraw = cfg.get('firewall', 'wrtune_block', 'src_mac');
		let wlist = type(wraw) == 'array' ? wraw : (type(wraw) == 'string' ? split(trim(wraw), /\s+/) : []);
		for (let wm in wlist) {
			let m = lc(trim('' + wm));
			if (m != '00:00:00:00:00:00') blocked_macs[m] = true;
		}
	}
} else {
	cfg.foreach('maofan', 'blocked', (s) => {
		if (s.enabled != '0' && type(s.mac) == 'string')
			blocked_macs[lc(trim(s.mac))] = true;
	});
}

let dhcp_by_mac = {};
let dhcp_by_ip = {};
for (let l in (call('luci-rpc', 'getDHCPLeases').dhcp_leases ?? [])) {
	if (l?.macaddr) {
		let lm = lc(l.macaddr);
		dhcp_by_mac[lm] = l;
		if (valid_ipv4(l.ipaddr))
			dhcp_by_ip[l.ipaddr] = { mac: lm, name: l.hostname ?? null };
	}
}

let static_by_mac = {};
let static_by_ip = {};
cfg.foreach('dhcp', 'host', (s) => {
	let macs = type(s.mac) == 'array' ? s.mac : (type(s.mac) == 'string' ? split(trim(s.mac), /\s+/) : []);
	let sip = (type(s.ip) == 'string' && valid_ipv4(s.ip)) ? trim(s.ip) : null;
	let sname = (type(s.name) == 'string' && length(trim(s.name))) ? trim(s.name) : null;
	for (let m in macs) {
		let sm = lc(m);
		static_by_mac[sm] = { ip: sip, name: sname };
		if (sip) static_by_ip[sip] = { mac: sm, name: sname };
	}
});

let hints = call('luci-rpc', 'getHostHints');
let hints_by_mac = {};
for (let m, v in hints)
	hints_by_mac[lc(m)] = v;

// Load cached per-device rates from daily stats if available
let daily_raw = parse(fs.readfile('/tmp/maofan-daily.json'));
let dev_rates = (type(daily_raw?.rates) == 'object') ? daily_raw.rates : {};

let mac_lookup = {};
let all_online = {};
for (let line in split(command('ip neigh show 2>/dev/null'), '\n')) {
	let m = match(line, /^([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+) dev ([A-Za-z0-9_.:-]+).*lladdr ([0-9a-fA-F:]{17}).* (REACHABLE|STALE|DELAY|PROBE|PERMANENT)/);
	if (!m || m[2] != lan.dev)
		continue;
	let ip = m[1];
	let raw_mac = lc(m[3]);
	let mac = dhcp_by_ip[ip]?.mac ?? static_by_ip[ip]?.mac ?? raw_mac;
	let name = custom_devices[mac]?.name ?? hints_by_mac[mac]?.name ?? dhcp_by_mac[mac]?.hostname ?? static_by_mac[mac]?.name ?? mac;
	let r = dev_rates[mac] ?? {};
	let rec = {
		mac: mac,
		name: name,
		ip: ip,
		rx: r.rx ?? null,
		tx: r.tx ?? null,
		blocked: !!blocked_macs[mac],
		relayed: (mac != raw_mac)
	};
	mac_lookup[mac] = rec;
	all_online[mac] = rec;
}
for (let m, l in dhcp_by_mac) {
	if (!mac_lookup[m]) {
		let r = dev_rates[m] ?? {};
		mac_lookup[m] = {
			mac: m,
			name: custom_devices[m]?.name ?? hints_by_mac[m]?.name ?? l.hostname ?? static_by_mac[m]?.name ?? m,
			ip: l.ipaddr ?? null,
			rx: r.rx ?? null,
			tx: r.tx ?? null,
			blocked: !!blocked_macs[m],
			relayed: false
		};
	}
}
for (let m, h in hints_by_mac) {
	if (!mac_lookup[m]) {
		let r = dev_rates[m] ?? {};
		mac_lookup[m] = {
			mac: m,
			name: custom_devices[m]?.name ?? h?.name ?? static_by_mac[m]?.name ?? m,
			ip: (type(h?.ipaddrs) == 'array' && length(h.ipaddrs)) ? h.ipaddrs[0] : (static_by_mac[m]?.ip ?? null),
			rx: r.rx ?? null,
			tx: r.tx ?? null,
			blocked: !!blocked_macs[m],
			relayed: false
		};
	}
}
for (let m, s in static_by_mac) {
	if (!mac_lookup[m]) {
		let r = dev_rates[m] ?? {};
		mac_lookup[m] = {
			mac: m,
			name: custom_devices[m]?.name ?? s.name ?? m,
			ip: s.ip ?? null,
			rx: r.rx ?? null,
			tx: r.tx ?? null,
			blocked: !!blocked_macs[m],
			relayed: false
		};
	}
}
for (let m, c in custom_devices) {
	if (!mac_lookup[m] && c?.name) {
		mac_lookup[m] = {
			mac: m,
			name: c.name,
			ip: null,
			rx: null,
			tx: null,
			blocked: !!blocked_macs[m],
			relayed: false
		};
	}
}

// Query configured APs in parallel via SSH
let configured_aps = load_configured_aps();
let ap_ips = {};
for (let ap in configured_aps)
	ap_ips[ap.ip] = true;

let ap_results = [];
let ap_wireless_macs = {};
let ap_wired_macs = {};
let ap_own_macs = {};
let gw_lan_mac = lc(trim(fs.readfile('/sys/class/net/' + lan.dev + '/address') ?? ''));
let ssh = find_ssh_bin();
let key = find_ssh_key();
let key_arg = key ? (' -i ' + key) : '';

if (length(configured_aps) && ssh) {
	let tmpdir = '/tmp/maofan-apq-' + now;
	system('mkdir -p ' + tmpdir);
	let jobs = [];
	for (let idx, ap in configured_aps) {
		let f = tmpdir + '/' + idx;
		push(jobs, '(' + ssh + key_arg + ' -o BatchMode=yes -o ConnectTimeout=3 -o StrictHostKeyChecking=accept-new root@' + ap.ip + " '" + REMOTE_PROBE_SH + "' > " + f + ' 2>/dev/null) &');
	}
	system(join(' ', jobs) + ' wait');

	// First pass: parse each AP and collect every paired AP's own MAC addresses
	let parsed_list = [];
	for (let idx, ap in configured_aps) {
		let raw = fs.readfile(tmpdir + '/' + idx);
		let parsed = parse_ap_probe(raw, mac_lookup);
		push(parsed_list, parsed);
		if (parsed) {
			let has_sta = length(parsed.sta_bssids ?? []) > 0;
			for (let d, inf in (parsed.ifaces ?? {})) {
				if (lc(inf.mode) == 'client') has_sta = true;
			}
			for (let om in (parsed.macs ?? []))
				ap_own_macs[om] = { name: ap.name || parsed.hostname || ap.ip, ip: ap.ip, has_relayd: !!parsed.has_relayd, has_sta: has_sta };
		}
	}

	// Second pass: auto-detect parent & link_type for each AP (Wi-Fi BSSID / relayd / wired bridge FDB)
	let auto_parent = {};
	let auto_link = {};
	let uplink_ports = {};

	for (let idx, ap in configured_aps) {
		let parsed = parsed_list[idx];
		if (!parsed) continue;
		// Find bridge uplink port (where gateway MAC is learned)
		let up_port = null;
		if (length(gw_lan_mac)) {
			for (let bm in (parsed.bmacs ?? [])) {
				if (bm.mac == gw_lan_mac) {
					up_port = bm.port;
					break;
				}
			}
		}
		uplink_ports[ap.ip] = up_port;

		// 1) Check if this AP connects to another paired AP over Wi-Fi (Client BSSID or Client assoclist)
		for (let bssid in (parsed.sta_bssids ?? [])) {
			let peer = ap_own_macs[bssid];
			if (peer && peer.ip != ap.ip) {
				auto_parent[ap.ip] = peer.ip;
				auto_link[ap.ip] = parsed.has_relayd ? 'relayd' : 'wifi';
				break;
			}
		}
		// 2) Check Master AP assoclists & Client STA assoclists for peer AP MACs (cycle-safe)
		//    and pre-collect ALL wireless client MACs across ALL APs before wired-port attribution
		for (let dev, inf in (parsed.ifaces ?? {})) {
			let is_sta = (lc(inf.mode) == 'client');
			for (let c in (inf.clients ?? [])) {
				let peer = ap_own_macs[c.mac];
				if (peer && peer.ip != ap.ip) {
					if (is_sta && !auto_parent[ap.ip] && auto_parent[peer.ip] != ap.ip) {
						auto_parent[ap.ip] = peer.ip;
						auto_link[ap.ip] = parsed.has_relayd ? 'relayd' : 'wifi';
					} else if (!is_sta && (peer.has_relayd || peer.has_sta) && !auto_parent[peer.ip] && auto_parent[ap.ip] != peer.ip) {
						auto_parent[peer.ip] = ap.ip;
						auto_link[peer.ip] = peer.has_relayd ? 'relayd' : 'wifi';
					}
				} else if (!is_sta) {
					ap_wireless_macs[c.mac] = true;
				}
			}
		}
		let is_wifi_uplink = !!(parsed.has_relayd || length(parsed.sta_bssids ?? []) > 0);
		// 3) Check if another paired AP's MAC is learned on a non-uplink wired port of THIS AP
		// (When THIS AP has a Wi-Fi/relayd uplink, all wired br-lan ports are downstream!)
		if (up_port != null || is_wifi_uplink) {
			for (let bm in (parsed.bmacs ?? [])) {
				if (up_port != null && bm.port == up_port) continue;
				let pname = parsed.bports[bm.port] ?? '';
				if (match(pname, /^(phy|wlan|wl|ath|ra|ap|sta)/)) continue;
				let child_peer = ap_own_macs[bm.mac];
				if (child_peer && child_peer.ip != ap.ip && !auto_parent[child_peer.ip] && auto_parent[ap.ip] != child_peer.ip) {
					auto_parent[child_peer.ip] = ap.ip;
					auto_link[child_peer.ip] = 'wired';
				}
			}
		}
	}

	// Third pass: relabel peer AP uplinks, collect wireless & wired clients, resolve final parent/link_type
	for (let idx, ap in configured_aps) {
		let parsed = parsed_list[idx];
		let eff_parent = (ap.parent == 'auto') ? (auto_parent[ap.ip] ?? 'gateway') : ap.parent;
		let eff_link = (ap.link_type == 'auto') ? (auto_link[ap.ip] ?? (parsed?.has_relayd ? 'relayd' : 'wired')) : ap.link_type;
		if (parsed) {
			let total_sta = 0;
			for (let r in parsed.radios) {
				for (let s in r.ssids) {
					for (let c in s.clients) {
						let peer = ap_own_macs[c.mac];
						if (peer && peer.ip != ap.ip) {
							c.name = peer.name + ' (Uplink)';
							c.ip = peer.ip;
							c.is_uplink = true;
						} else {
							ap_wireless_macs[c.mac] = true;
						}
						total_sta++;
					}
				}
			}

			let uplink_port = uplink_ports[ap.ip];
			let is_wifi_up = !!(parsed.has_relayd || length(parsed.sta_bssids ?? []) > 0);
			let ap_wired = [];
			let seen_w = {};
			if (uplink_port != null || is_wifi_up) {
				for (let bm in (parsed.bmacs ?? [])) {
					if ((uplink_port != null && bm.port == uplink_port) || seen_w[bm.mac])
						continue;
					let pname = parsed.bports[bm.port] ?? ('port' + bm.port);
					if (match(pname, /^(phy|wlan|wl|ath|ra|ap|sta)/))
						continue;
					if (bm.mac == gw_lan_mac || ap_own_macs[bm.mac] || ap_wireless_macs[bm.mac])
						continue;
					let info = mac_lookup[bm.mac];
					if (!info)
						continue;
					seen_w[bm.mac] = true;
					ap_wired_macs[bm.mac] = true;
					push(ap_wired, {
						mac: bm.mac,
						name: info.name ?? bm.mac,
						ip: info.ip ?? null,
						port: pname,
						rx: info.rx ?? null,
						tx: info.tx ?? null,
						blocked: !!info.blocked
					});
					total_sta++;
				}
			}

			push(ap_results, {
				id: ap.id,
				ip: ap.ip,
				name: ap.name,
				parent: eff_parent,
				parent_cfg: ap.parent,
				link_type: eff_link,
				link_type_cfg: ap.link_type,
				online: true,
				hostname: parsed.hostname || ap.name,
				model: parsed.model || 'OpenWrt AP',
				uptime: parsed.uptime,
				radios: parsed.radios,
				wired_clients: ap_wired,
				client_count: total_sta
			});
		} else {
			push(ap_results, {
				id: ap.id,
				ip: ap.ip,
				name: ap.name,
				parent: eff_parent,
				parent_cfg: ap.parent,
				link_type: eff_link,
				link_type_cfg: ap.link_type,
				online: false,
				error: 'SSH ile ulaşılamadı',
				hostname: ap.name,
				model: 'OpenWrt AP',
				uptime: null,
				radios: [],
				wired_clients: [],
				client_count: 0
			});
		}
	}
	system('rm -rf ' + tmpdir);
} else {
	for (let ap in configured_aps) {
		push(ap_results, {
			id: ap.id,
			ip: ap.ip,
			name: ap.name,
			parent: ap.parent,
			link_type: ap.link_type,
			online: false,
			error: 'openssh-client kurulu değil',
			hostname: ap.name,
			model: 'OpenWrt AP',
			uptime: null,
			radios: [],
			client_count: 0
		});
	}
}

// Local gateway Wi-Fi radios (if any)
let gw_radios = [];
let gw_wifi_macs = {};
if (type(gw_radios_raw) == 'object' || type(gw_radios_raw) == 'array') {
	for (let rk, r in gw_radios_raw) {
		if (type(r) != 'object') continue;
		let ssids = [];
		for (let iface in (r.interfaces ?? [])) {
			if (type(iface) != 'object') continue;
			let cl = [];
			for (let sta in (iface.clients ?? [])) {
				let sm = lc(sta?.mac ?? '');
				if (!sm) continue;
				gw_wifi_macs[sm] = true;
				let ci = mac_lookup[sm] ?? {};
				push(cl, {
					mac: sm,
					name: ci.name ?? sm,
					ip: ci.ip ?? null,
					signal: sta.signal ?? null,
					rx_rate: sta.rx?.rate ? (sta.rx.rate / 1000.0) : null,
					tx_rate: sta.tx?.rate ? (sta.tx.rate / 1000.0) : null,
					rx: ci.rx ?? null,
					tx: ci.tx ?? null,
					blocked: !!ci.blocked
				});
			}
			push(ssids, {
				device: iface.ifname ?? '',
				ssid: iface.ssid ?? iface.ifname ?? 'Wi-Fi',
				clients: cl
			});
		}
		if (length(ssids)) {
			push(gw_radios, {
				band: r.band ?? 'Wi-Fi',
				channel: r.channel ?? null,
				width: r.htmode ?? null,
				ssids: ssids
			});
		}
	}
}

// Remaining wired/LAN clients on gateway (excluding paired APs, their own MACs, and clients already under an AP)
let wired_clients = [];
for (let mac, c in all_online) {
	if (ap_wireless_macs[mac] || ap_wired_macs[mac] || gw_wifi_macs[mac] || ap_ips[c.ip] || ap_own_macs[mac])
		continue;
	push(wired_clients, c);
}
sort(wired_clients, (a, b) => (((b.rx ?? 0) + (b.tx ?? 0)) - ((a.rx ?? 0) + (a.tx ?? 0))));

// WAN summary with live wan_rates / wan_latest / wan_latencies from maofan-history.json
let hist = parse(fs.readfile('/tmp/maofan-history.json'));
let wan_rates = (type(hist?.wan_rates) == 'object') ? hist.wan_rates : {};
let wan_latest = (type(hist?.wan_latest) == 'object') ? hist.wan_latest : {};
let wan_lats = (type(hist?.wan_latencies) == 'object') ? hist.wan_latencies : {};
let wans_out = [];
for (let w in (wan_info.wans ?? [])) {
	let wr = (type(wan_rates[w.name]) == 'object') ? wan_rates[w.name]
		: ((w.name == wan_info.primary?.name) ? wan_latest : null);
	let wl = (type(wan_lats[w.name]) == 'object') ? wan_lats[w.name].ms
		: ((w.name == wan_info.primary?.name) ? hist?.gateway_latency_ms : null);
	push(wans_out, {
		name: w.name,
		label: w.label ?? w.name,
		up: !!w.up,
		proto: w.proto ?? null,
		ip: w.ip ?? null,
		gateway: w.gateway ?? null,
		device: w.device ?? null,
		uptime: w.uptime ?? null,
		latency_ms: wl ?? null,
		rx: wr?.rx ?? null,
		tx: wr?.tx ?? null
	});
}

respond({
	ok: true,
	time: now,
	wans: wans_out,
	gateway: {
		hostname: board?.hostname ?? 'OpenWrt',
		model: board?.model ?? 'OpenWrt',
		ip: lan.ip ?? '192.168.1.1',
		lan_dev: lan.dev,
		uptime: info?.uptime ?? null,
		radios: gw_radios
	},
	aps: ap_results,
	wired_clients: wired_clients,
	ssh_pubkey: ensure_ssh_pubkey()
});
