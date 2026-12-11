'use strict';
import * as fs from 'fs';
import { cursor } from 'uci';
import { connect } from 'ubus';
import { discover_wans } from './wan.uc';

const STUN_BIN = '/usr/libexec/maofan-stun';

let sock = null;
let sock_err = null;
try {
	sock = require('socket');
} catch (e) {
	sock_err = '' + e;
}

const c = cursor();
const host = trim(c.get('maofan', 'main', 'stun_host') ?? '') || 'stun.stunprotocol.org';
const port = +(c.get('maofan', 'main', 'stun_port') ?? 3478) || 3478;
const bus = connect();

function ubus_call(obj, method, args) {
	try {
		return bus.call(obj, method, args ?? {}) ?? {};
	} catch (e) {
		return {};
	}
}

function u16(v) {
	return chr((v >> 8) & 255) + chr(v & 255);
}

function n16(s, i) {
	return ord(s, i) * 256 + ord(s, i + 1);
}

function is_ipv4_literal(s) {
	if (type(s) != 'string' || !match(s, /^\d+\.\d+\.\d+\.\d+$/))
		return false;
	for (let p in split(s, '.')) {
		if (+p > 255)
			return false;
	}
	return true;
}

function is_public4(ip) {
	if (!is_ipv4_literal(ip))
		return false;
	let a = map(split(ip, '.'), v => +v);
	let o0 = a[0], o1 = a[1], o2 = a[2];
	if (o0 == 0 || o0 == 10 || o0 == 127 || o0 >= 224)
		return false;
	if (o0 == 100 && o1 >= 64 && o1 <= 127)
		return false;
	if (o0 == 169 && o1 == 254)
		return false;
	if (o0 == 172 && o1 >= 16 && o1 <= 31)
		return false;
	if (o0 == 192 && o1 == 0 && (o2 == 0 || o2 == 2))
		return false;
	if (o0 == 192 && o1 == 88 && o2 == 99)
		return false;
	if (o0 == 192 && o1 == 168)
		return false;
	// 198.18.0.0/15: benchmark / proxy Fake-IP pool
	if (o0 == 198 && (o1 == 18 || o1 == 19))
		return false;
	if (o0 == 198 && o1 == 51 && o2 == 100)
		return false;
	if (o0 == 203 && o1 == 0 && o2 == 113)
		return false;
	return true;
}

// External third-party DoH resolvers removed for privacy/security.
function query_doh_a(domain) {
	return null;
}

function run_native_stun(target_host, target_port, wan_ip, wan_dev, wan_status, forced_ip) {
	if (!match(target_host, /^[A-Za-z0-9.-]{1,253}$/))
		return null;
	let args = [STUN_BIN, '-h', target_host, '-p', '' + target_port];
	if (is_ipv4_literal(wan_ip)) {
		push(args, '-b');
		push(args, wan_ip);
	}
	if (type(wan_dev) == 'string' && match(wan_dev, /^[A-Za-z0-9_.:-]{1,32}$/)) {
		push(args, '-i');
		push(args, wan_dev);
	}
	if (forced_ip && is_ipv4_literal(forced_ip)) {
		push(args, '-a');
		push(args, forced_ip);
	} else {
		let dcnt = 0;
		for (let d in (wan_status?.['dns-server'] ?? [])) {
			if (is_public4(d) && dcnt < 2) {
				push(args, '-d');
				push(args, d);
				dcnt++;
			}
		}
	}

	let cmd = '';
	for (let i = 0; i < length(args); i++) {
		if (i > 0) cmd += ' ';
		cmd += "'" + args[i] + "'";
	}
	let p = fs.popen(cmd + ' 2>/dev/null', 'r');
	if (!p)
		return null;
	let out = p.read(8192) ?? '';
	p.close();
	if (!length(trim(out)))
		return null;
	try {
		return json(out);
	} catch (e) {
		return null;
	}
}

function probe_via_binary(target_host, target_port, wan_ip, wan_dev, wan_status) {
	let r = run_native_stun(target_host, target_port, wan_ip, wan_dev, wan_status, null);
	if (!r)
		return null;
	// If upstream router hijacks port-53 DNS to Fake-IP, resolve STUN host via DoH and retry
	if (!r.ok && r.code == 'dns_failed' && !is_ipv4_literal(target_host)) {
		let doh_ip = query_doh_a(target_host);
		if (doh_ip) {
			let r2 = run_native_stun(target_host, target_port, wan_ip, wan_dev, wan_status, doh_ip);
			if (r2)
				return r2;
		}
	}
	return r;
}

// --- Pure ucode RFC 5780 fallback (used only when maofan-stun binary is absent and ucode-mod-socket works) ---

function dns_skip_name(buf, offset) {
	let len = length(buf);
	let pos = offset;
	let jumps = 0;
	while (pos < len && jumps < 16) {
		let b = ord(buf, pos);
		if (b == 0) return pos + 1;
		if ((b & 0xc0) == 0xc0) return pos + 2;
		pos += 1 + b;
		jumps++;
	}
	return -1;
}

function query_dns_a_direct(domain, dns_ip, wan_ip, wan_dev) {
	let s = sock.create(sock.AF_INET, sock.SOCK_DGRAM, 0);
	if (!s) return null;
	let resolved = null;
	try {
		if (!s.bind({ family: sock.AF_INET, address: wan_ip, port: 0 })) die('bind');
		if (wan_dev && !s.setopt(sock.SOL_SOCKET, sock.SO_BINDTODEVICE, wan_dev)) die('binddev');

		let random = fs.open('/dev/urandom', 'r');
		let txid = random ? random.read(2) : chr(0x4d, 0x46);
		if (random) random.close();

		let qname = '';
		for (let label in split(domain, '.')) {
			if (!length(label) || length(label) > 63) continue;
			qname += chr(length(label)) + label;
		}
		qname += chr(0);

		let pkt = txid + chr(0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00) + qname + u16(1) + u16(1);
		let dest = { family: sock.AF_INET, address: dns_ip, port: 53 };
		let data = null;
		for (let attempt = 0; attempt < 2; attempt++) {
			s.send(pkt, 0, dest);
			let ev = sock.poll(1200, s);
			if (!ev || !length(ev) || !(ev[0][1] & sock.POLLIN)) continue;
			let from = {};
			let rx = s.recv(1500, 0, from);
			if (!rx || length(rx) < 12 || substr(rx, 0, 2) != txid) continue;
			if (from.address != dns_ip || from.port != 53) continue;
			data = rx;
			break;
		}
		if (!data) die('timeout');

		let qdcount = n16(data, 4);
		let ancount = n16(data, 6);
		let pos = 12;
		for (let i = 0; i < qdcount; i++) {
			pos = dns_skip_name(data, pos);
			if (pos < 0 || pos + 4 > length(data)) die('q');
			pos += 4;
		}
		for (let i = 0; i < ancount; i++) {
			pos = dns_skip_name(data, pos);
			if (pos < 0 || pos + 10 > length(data)) die('a');
			let rtype = n16(data, pos);
			let rclass = n16(data, pos + 2);
			let rdlen = n16(data, pos + 8);
			pos += 10;
			if (pos + rdlen > length(data)) die('rd');
			if (rtype == 1 && rclass == 1 && rdlen == 4) {
				let ip = sprintf('%d.%d.%d.%d', ord(data, pos), ord(data, pos + 1), ord(data, pos + 2), ord(data, pos + 3));
				if (is_public4(ip)) {
					resolved = ip;
					break;
				}
			}
			pos += rdlen;
		}
	} catch (e) {}
	s.close();
	return resolved;
}

function resolve_stun_ip(domain, p_port, wan_ip, wan_dev, wan_status) {
	if (is_ipv4_literal(domain))
		return domain;

	let infos = sock.addrinfo(domain, p_port, { family: sock.AF_INET, socktype: sock.SOCK_DGRAM });
	for (let info in (infos ?? [])) {
		let ip = info?.addr?.address;
		if (ip && is_public4(ip))
			return ip;
	}

	let candidates = [];
	for (let d in (wan_status?.['dns-server'] ?? [])) {
		if (is_public4(d)) push(candidates, d);
	}
	for (let dns_ip in candidates) {
		let resolved = query_dns_a_direct(domain, dns_ip, wan_ip, wan_dev);
		if (resolved) return resolved;
	}

	let doh_ip = query_doh_a(domain);
	if (doh_ip) return doh_ip;

	if (length(infos ?? []) && infos[0]?.addr?.address) {
		let fallback_ip = infos[0].addr.address;
		if (!match(fallback_ip, /^198\.(18|19)\./))
			return fallback_ip;
	}
	return null;
}

function address(s, xor) {
	if (length(s) != 8 || ord(s, 1) != 1) return null;
	let p = n16(s, 2) ^ (xor ? 0x2112 : 0);
	let a = [];
	let key = [0x21, 0x12, 0xa4, 0x42];
	for (let i = 0; i < 4; i++)
		push(a, ord(s, i + 4) ^ (xor ? key[i] : 0));
	return { family: sock.AF_INET, address: join('.', a), port: p };
}

function parse(data, id) {
	if (length(data) < 20 || n16(data, 0) != 0x101 || substr(data, 4, 4) != chr(0x21) + chr(0x12) + chr(0xa4) + chr(0x42) || substr(data, 8, 12) != id)
		return null;
	let end = 20 + n16(data, 2);
	if (end > length(data)) return null;
	let out = {};
	for (let i = 20; i + 4 <= end;) {
		let t = n16(data, i);
		let n = n16(data, i + 2);
		i += 4;
		if (i + n > end) return null;
		let a = address(substr(data, i, n), t == 0x20);
		if (t == 0x20) out.mapped = a;
		else if (t == 1 && !out.mapped) out.mapped = a;
		else if (t == 0x802c || t == 5) out.other = a;
		i += n + ((4 - n % 4) % 4);
	}
	return out.mapped ? out : null;
}

function request(s, dest, change, match_mode, expect_addr) {
	let random = fs.open('/dev/urandom', 'r');
	let id = random.read(12);
	random.close();
	let attr = change ? u16(3) + u16(4) + chr(0) + chr(0) + chr(0) + chr(change) : '';
	let packet = u16(1) + u16(length(attr)) + chr(0x21) + chr(0x12) + chr(0xa4) + chr(0x42) + id + attr;
	for (let attempt = 0; attempt < 2; attempt++) {
		s.send(packet, 0, dest);
		for (let k = 0; k < 4; k++) {
			let ev = sock.poll(1500, s);
			if (!ev || !length(ev) || !(ev[0][1] & sock.POLLIN)) break;
			let from = {};
			let data = s.recv(2048, 0, from);
			if (!data) continue;
			if (match_mode == 0 && (from.address != expect_addr.address || from.port != expect_addr.port)) continue;
			if (match_mode == 1 && (from.address == expect_addr.address || from.port == expect_addr.port)) continue;
			if (match_mode == 2 && (from.address != expect_addr.address || from.port == expect_addr.port)) continue;
			let out = parse(data, id);
			if (out) return out;
		}
	}
	return null;
}

function create_bound_socket(wan_ip, wan_dev) {
	let s = sock.create(sock.AF_INET, sock.SOCK_DGRAM, 0);
	if (!s) die('UDP soketi oluşturulamadı');
	if (!s.bind({ family: sock.AF_INET, address: wan_ip, port: 0 })) {
		s.close();
		die('Çıkış IPv4 adresine bağlanılamadı');
	}
	if (wan_dev && !s.setopt(sock.SOL_SOCKET, sock.SO_BINDTODEVICE, wan_dev)) {
		s.close();
		die('Çıkış ağ arabirimine bağlanılamadı');
	}
	return s;
}

function probe_via_ucode(target_host, target_port, wan_ip, wan_dev, wan_status) {
	let out = { server: target_host, port: target_port, type: 'unknown', note: null, error: null };
	let resolved_ip = resolve_stun_ip(target_host, target_port, wan_ip, wan_dev, wan_status);
	if (!resolved_ip) {
		out.error = 'STUN sunucusu (' + target_host + ') için IPv4 çözümlenemedi';
		return out;
	}
	out.resolved_ip = resolved_ip;

	let s_a = null;
	let s_b = null;
	try {
		// Socket A: Mapping Behavior Test (RFC 5780)
		s_a = create_bound_socket(wan_ip, wan_dev);
		let dest = { family: sock.AF_INET, address: resolved_ip, port: target_port };
		let first = request(s_a, dest, 0, 0, dest);
		if (!first)
			die('STUN sunucusu yanıt vermiyor veya uyumsuz');

		out.public_ip = first.mapped.address;
		out.public_port = first.mapped.port;

		if (first.mapped.address == wan_ip && first.mapped.port == s_a.sockname().port) {
			out.type = 'open';
			out.note = 'Bu UDP testinde adres veya port çevirisi gözlenmedi';
		} else if (first.other && first.other.address != dest.address && first.other.port != dest.port) {
			let second = request(s_a, first.other, 0, 0, first.other);
			s_a.close();
			s_a = null;
			if (!second) {
				out.note = 'Genel IPv4 alındı; yedek STUN adresi yanıt vermediği için NAT türü ayrıntılanamadı';
			} else if (second.mapped.address != first.mapped.address || second.mapped.port != first.mapped.port) {
				out.type = 'symmetric';
				out.note = 'NAT4 (Simetrik): Farklı hedeflere UDP genel eşlemesi değişiyor';
			} else {
				// Socket B: Fresh UDP port for Filtering Test (never touched OTHER-ADDRESS)
				s_b = create_bound_socket(wan_ip, wan_dev);
				let b1 = request(s_b, dest, 0, 0, dest);
				if (!b1)
					die('Filtreleme testi el sıkışması başarısız');
				if (request(s_b, dest, 6, 1, dest)) {
					out.type = 'full-cone';
					out.note = 'NAT1 (Full Cone): Eşleme sabit, herhangi bir dış IP geri bağlantı kurabilir';
				} else if (request(s_b, dest, 2, 2, dest)) {
					out.type = 'restricted';
					out.note = 'NAT2 (Restricted Cone): Eşleme sabit, aynı IP farklı porttan erişebilir';
				} else {
					out.type = 'port-restricted';
					out.note = 'NAT3 (Port-Restricted Cone): Eşleme sabit, yalnızca aynı IP ve port geri bağlanabilir';
				}
			}
		} else {
			out.note = 'Genel IPv4 alındı; sunucu tam test için alternatif adres döndürmedi';
		}
	} catch (e) {
		out.error = '' + e;
	}
	if (s_a) s_a.close();
	if (s_b) s_b.close();
	return out;
}

function probe_single_wan(w, candidates, has_bin, prev_entry) {
	let wan_status = w?.status ?? {};
	let res = {
		server: host,
		port,
		time: time(),
		wan_ip: w?.ip ?? null,
		device: w?.device ?? null,
		type: 'unknown',
		note: 'NAT türü belirlenemedi'
	};
	try {
		if (!w?.up || !res.wan_ip)
			die('Üst bağlantıda kullanılabilir IPv4 yok');

		if (!has_bin && !sock) {
			if (sock_err)
				res.socket_error = sock_err;
			die('maofan-stun veya ucode-mod-socket bulunamadı');
		}

		let partial = null;
		let last_err = null;
		let done = false;
		for (let cand in candidates) {
			let r = null;
			let used_method = null;
			if (has_bin) {
				r = probe_via_binary(cand[0], cand[1], res.wan_ip, res.device, wan_status);
				used_method = 'maofan-stun';
			}
			if (!r && sock) {
				r = probe_via_ucode(cand[0], cand[1], res.wan_ip, res.device, wan_status);
				used_method = 'ucode-stun';
			}
			if (!r) {
				last_err = 'STUN testi çıktı üretmedi';
				continue;
			}
			if (r.type && r.type != 'unknown') {
				res.actual_server = r.server ?? cand[0];
				res.resolved_ip = r.resolved_ip;
				res.public_ip = r.public_ip;
				res.public_port = r.public_port;
				res.type = r.type;
				res.method = used_method;
				res.note = r.note;
				done = true;
				break;
			}
			if (r.public_ip && !partial) {
				partial = r;
				partial.method = used_method;
			}
			if (r.error)
				last_err = r.error;
		}

		if (!done) {
			if (partial) {
				res.actual_server = partial.server;
				res.resolved_ip = partial.resolved_ip;
				res.public_ip = partial.public_ip;
				res.public_port = partial.public_port;
				res.method = partial.method;
				res.note = partial.note ?? 'Genel IPv4 alındı ancak NAT türü ayrıntılanamadı';
			} else {
				die(last_err ?? 'STUN sunucusu yanıt vermiyor veya uyumsuz');
			}
		}
	} catch (e) {
		res.error = '' + e;
	}

	res.time = time();

	// Keep existing valid NAT cache for the same WAN IP if this refresh failed transiently
	if ((res.error || !res.public_ip) && type(prev_entry) == 'object' && !prev_entry.error && prev_entry.public_ip &&
		prev_entry.wan_ip == res.wan_ip && prev_entry.device == res.device && prev_entry.server == res.server) {
		return { entry: prev_entry, preserved: true };
	}
	return { entry: res, preserved: false };
}

let wan_info = discover_wans(c, ubus_call);
let targets = length(wan_info.wans) ? wan_info.wans : [{ name: 'wan', up: false, ip: null, device: null, status: {} }];

let prev_nat = null;
let prev_raw = fs.readfile('/tmp/maofan-nat.json');
if (prev_raw) {
	try { prev_nat = json(prev_raw); } catch (e) {}
}

let has_bin = fs.access(STUN_BIN, 'x');

// Only use configured STUN server (default: stun.stunprotocol.org:3478)
let candidates = [[host, port]];

let wans_result = {};
let all_preserved = true;
for (let w in targets) {
	let prev_entry = prev_nat?.wans?.[w.name];
	if (!prev_entry && prev_nat && !prev_nat.wans && prev_nat.wan_ip == w.ip && prev_nat.device == w.device)
		prev_entry = prev_nat;
	let out = probe_single_wan(w, candidates, has_bin, prev_entry);
	wans_result[w.name] = out.entry;
	if (!out.preserved)
		all_preserved = false;
}

let primary_name = wan_info.primary?.name ?? targets[0].name;
let main_entry = wans_result[primary_name] ?? wans_result[keys(wans_result)[0]];
if (main_entry?.error || !main_entry?.public_ip) {
	for (let k in keys(wans_result)) {
		let cand = wans_result[k];
		if (!cand.error && cand.public_ip) {
			main_entry = cand;
			break;
		}
	}
}

let result = {
	version: 2,
	server: main_entry.server,
	port: main_entry.port,
	time: main_entry.time,
	wan_ip: main_entry.wan_ip,
	device: main_entry.device,
	type: main_entry.type,
	note: main_entry.note,
	wans: wans_result
};
if (main_entry.actual_server) result.actual_server = main_entry.actual_server;
if (main_entry.resolved_ip) result.resolved_ip = main_entry.resolved_ip;
if (main_entry.public_ip) result.public_ip = main_entry.public_ip;
if (main_entry.public_port != null) result.public_port = main_entry.public_port;
if (main_entry.method) result.method = main_entry.method;
if (main_entry.error) result.error = main_entry.error;
if (main_entry.socket_error) result.socket_error = main_entry.socket_error;

if (!all_preserved) {
	fs.writefile('/tmp/maofan-nat.json.new', sprintf('%J', result));
	fs.rename('/tmp/maofan-nat.json.new', '/tmp/maofan-nat.json');
}
print(result, '\n');
