'use strict';
import * as fs from 'fs';
import { cursor } from 'uci';
import { connect } from 'ubus';

const MODE_ARG = ARGV[0] || 'set';

function respond(obj) {
	print(sprintf('%J\n', obj));
	exit(0);
}

function valid_mac(mac) {
	if (type(mac) != 'string')
		return false;
	let m = lc(trim(mac));
	if (!match(m, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/))
		return false;
	if (m == '00:00:00:00:00:00' || m == 'ff:ff:ff:ff:ff:ff')
		return false;
	return true;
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

function find_nft() {
	if (fs.access('/usr/sbin/nft', 'x'))
		return '/usr/sbin/nft';
	if (fs.access('/sbin/nft', 'x'))
		return '/sbin/nft';
	return null;
}

function get_lan_info(cfg) {
	let lan_dev = 'br-lan';
	let lan_ip = null;
	try {
		let bus = connect();
		if (bus) {
			let st = bus.call('network.interface.lan', 'status', {});
			if (st) {
				let dev = st.l3_device ?? st.device;
				if (type(dev) == 'string' && match(dev, /^[A-Za-z0-9_.:-]{1,32}$/))
					lan_dev = dev;
				let addr = st['ipv4-address']?.[0]?.address;
				if (type(addr) == 'string' && valid_ipv4(addr))
					lan_ip = trim(addr);
			}
		}
	} catch (e) {}
	if (!lan_ip) {
		let raw_ip = cfg.get('network', 'lan', 'ipaddr');
		if (type(raw_ip) == 'array' && length(raw_ip))
			raw_ip = raw_ip[0];
		if (type(raw_ip) == 'string') {
			let ip = split(trim(raw_ip), '/')[0];
			if (valid_ipv4(ip))
				lan_ip = ip;
		}
	}
	return { dev: lan_dev, ip: lan_ip };
}

function has_flow_offloading(cfg) {
	let enabled = false;
	cfg.foreach('firewall', 'defaults', (s) => {
		if (s.flow_offloading == '1' || s.flow_offloading_hw == '1')
			enabled = true;
	});
	return enabled;
}

function sync_nft(cfg, flush_offload) {
	let nft = find_nft();
	if (!nft)
		return { ok: false, error: 'nftables (/usr/sbin/nft) bulunamadı' };

	let macs = [];
	let ips = [];
	let seen_mac = {};
	let seen_ip = {};

	cfg.foreach('maofan', 'blocked', (s) => {
		if (s.enabled == '0')
			return;
		let mode = lc(trim('' + (s.mode ?? 'mac')));
		if (mode == 'ip') {
			let ip = type(s.ip) == 'string' ? trim(s.ip) : '';
			if (valid_ipv4(ip) && !seen_ip[ip]) {
				seen_ip[ip] = true;
				push(ips, ip);
			}
		} else {
			let mac = type(s.mac) == 'string' ? lc(trim(s.mac)) : '';
			if (valid_mac(mac) && !seen_mac[mac]) {
				seen_mac[mac] = true;
				push(macs, mac);
			}
		}
	});

	if (!length(macs) && !length(ips)) {
		system(nft + ' delete table inet maofan_block >/dev/null 2>&1');
		return { ok: true, mac_count: 0, ip_count: 0 };
	}

	let lan = get_lan_info(cfg);
	let script =
		'table inet maofan_block\n' +
		'delete table inet maofan_block\n' +
		'table inet maofan_block {\n' +
		'  set blocked_macs {\n' +
		'    type ether_addr\n' +
		(length(macs) ? ('    elements = { ' + join(', ', macs) + ' }\n') : '') +
		'  }\n' +
		'  set blocked_ips {\n' +
		'    type ipv4_addr\n' +
		(length(ips) ? ('    elements = { ' + join(', ', ips) + ' }\n') : '') +
		'  }\n' +
		'  chain forward {\n' +
		'    type filter hook forward priority -5; policy accept;\n' +
		'    iifname "' + lan.dev + '" oifname != "' + lan.dev + '" ether saddr @blocked_macs counter drop\n' +
		'    iifname "' + lan.dev + '" oifname != "' + lan.dev + '" ip saddr @blocked_ips counter drop\n' +
		'    oifname "' + lan.dev + '" iifname != "' + lan.dev + '" ip daddr @blocked_ips counter drop\n' +
		'  }\n' +
		'}\n';

	let p = fs.popen(nft + ' -f - 2>/dev/null', 'w');
	if (!p)
		return { ok: false, error: 'nft işlemi başlatılamadı' };
	p.write(script);
	let rc = p.close();
	if (rc != 0)
		return { ok: false, error: 'nftables engelleme kuralları yüklenemedi' };

	// Evict any already-offloaded flows in fw4 flowtable so active connections drop immediately
	if (flush_offload && has_flow_offloading(cfg) && fs.access('/sbin/fw4', 'x')) {
		system('/sbin/fw4 reload >/dev/null 2>&1');
	}

	return { ok: true, mac_count: length(macs), ip_count: length(ips) };
}

function has_wrtune_block(cfg) {
	return cfg.get('firewall', 'wrtune_block') == 'rule';
}

function get_wrtune_macs(cfg) {
	let raw = cfg.get('firewall', 'wrtune_block', 'src_mac');
	let list = type(raw) == 'array' ? raw : (type(raw) == 'string' ? split(trim(raw), /\s+/) : []);
	let out = [];
	let seen = {};
	for (let item in list) {
		let m = lc(trim('' + item));
		if (valid_mac(m) && !seen[m]) {
			seen[m] = true;
			push(out, uc(m));
		}
	}
	return out;
}

function sync_wrtune_block(cfg, mac, blocked) {
	let mac_lc = lc(mac);
	let current = get_wrtune_macs(cfg);
	let next = ['00:00:00:00:00:00'];
	let found = false;
	for (let m in current) {
		if (lc(m) == mac_lc) {
			found = true;
			if (blocked)
				push(next, uc(mac_lc));
		} else {
			push(next, m);
		}
	}
	if (blocked && !found)
		push(next, uc(mac_lc));

	cfg.set('firewall', 'wrtune_block', 'src_mac', next);
	cfg.set('firewall', 'wrtune_block', 'enabled', '1');
	if (!cfg.commit('firewall'))
		return { ok: false, error: 'firewall.wrtune_block kaydedilemedi' };

	// Clean any stale maofan blocked entry for this MAC so Wrtune remains single source of truth
	let sid = 'b_' + replace(mac_lc, /:/g, '');
	if (cfg.get('maofan', sid)) {
		cfg.delete('maofan', sid);
		cfg.commit('maofan');
	}

	if (fs.access('/sbin/fw4', 'x'))
		system('/sbin/fw4 reload >/dev/null 2>&1');
	else if (fs.access('/usr/sbin/wrtune-block-sync', 'x'))
		system('/usr/sbin/wrtune-block-sync >/dev/null 2>&1');

	return { ok: true };
}

let cfg = cursor();

if (MODE_ARG == 'sync') {
	if (has_wrtune_block(cfg)) {
		if (fs.access('/usr/sbin/wrtune-block-sync', 'x'))
			system('/usr/sbin/wrtune-block-sync >/dev/null 2>&1');
		exit(0);
	}
	let res = sync_nft(cfg, false);
	if (!res.ok)
		exit(1);
	exit(0);
}

let req = null;
try {
	if (fs.stdin && !fs.stdin.isatty()) {
		let raw = fs.stdin.read(4096);
		if (raw && length(trim(raw)))
			req = json(raw);
	}
} catch (e) {}

if (type(req) != 'object' || !valid_mac(req.mac))
	respond({ ok: false, error: 'Geçerli bir MAC adresi gerekli' });

let mac = lc(trim(req.mac));
let blocked = (req.blocked === true || req.blocked === 1 || req.blocked === '1');
let mode = (type(req.mode) == 'string' && lc(trim(req.mode)) == 'ip') ? 'ip' : 'mac';
let ip = type(req.ip) == 'string' ? trim(req.ip) : '';

let lan = get_lan_info(cfg);
if (blocked && lan.ip && valid_ipv4(ip) && ip == lan.ip)
	respond({ ok: false, error: 'Yönlendiricinin kendi IP adresi engellenemez' });

// Two-way sync mode when Wrtune's firewall.wrtune_block rule is present
if (has_wrtune_block(cfg)) {
	let wres = sync_wrtune_block(cfg, mac, blocked);
	if (!wres.ok)
		respond({ ok: false, error: wres.error || 'Güvenlik duvarı güncellenemedi' });
	respond({
		ok: true,
		mac: mac,
		blocked: blocked,
		mode: blocked ? mode : null,
		ip: (blocked && valid_ipv4(ip)) ? ip : null,
		backend: 'wrtune'
	});
}

if (blocked && mode == 'ip') {
	if (!valid_ipv4(ip))
		respond({ ok: false, error: 'IP bazlı engelleme için geçerli bir IPv4 adresi gerekli' });
}

let sid = 'b_' + replace(mac, /:/g, '');
if (blocked) {
	cfg.set('maofan', sid, 'blocked');
	cfg.set('maofan', sid, 'mac', mac);
	cfg.set('maofan', sid, 'mode', mode);
	cfg.set('maofan', sid, 'enabled', '1');
	if (valid_ipv4(ip))
		cfg.set('maofan', sid, 'ip', ip);
	else
		cfg.delete('maofan', sid, 'ip');
} else {
	cfg.delete('maofan', sid);
}

if (!cfg.commit('maofan'))
	respond({ ok: false, error: 'Engelleme ayarı kaydedilemedi' });

let sync_res = sync_nft(cfg, blocked);
if (!sync_res.ok)
	respond({ ok: false, error: sync_res.error || 'Güvenlik duvarı güncellenemedi' });

respond({
	ok: true,
	mac: mac,
	blocked: blocked,
	mode: blocked ? mode : null,
	ip: (blocked && valid_ipv4(ip)) ? ip : null
});
