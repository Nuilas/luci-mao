'use strict';
'require baseclass';
'require maofan.core as core';
'require maofan.overlays as overlays';

var VERSION = '1.7.4';
var SVG_NS = 'http://www.w3.org/2000/svg';
var DEFAULT_VISIBLE_DEVICES = 6;

var ICONS = {
	down: 'M12 5v14M6 13l6 6 6-6',
	up: 'M12 19V5M6 11l6-6 6 6',
	link: 'M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.2M14 11a5 5 0 0 0-7.07 0L4.8 13.12a5 5 0 0 0 7.07 7.07l1.4-1.4',
	nat: 'M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM5 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM19 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM10.5 7.5L6.5 16M13.5 7.5l4 8.5',
	refresh: 'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5',
	reboot: 'M12 3v7M6.8 6.2a8 8 0 1 0 10.4 0',
	chart: 'M4 19V11M9.5 19V6M15 19v-8M20.5 19V4',
	globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18',
	devices: 'M3 5.5A1.5 1.5 0 0 1 4.5 4h15A1.5 1.5 0 0 1 21 5.5v9A1.5 1.5 0 0 1 19.5 16h-15A1.5 1.5 0 0 1 3 14.5v-9zM8 20h8M12 16v4',
	router: 'M4 14h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM7 17h.01M11 17h.01M16 14V6M12 14V9M8 14v-3',
	clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
	wifi: 'M5 12.5a10 10 0 0 1 14 0M8.2 15.8a5.5 5.5 0 0 1 7.6 0M12 19h.01',
	wired: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
	tv: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v9A1.5 1.5 0 0 1 19.5 17h-15A1.5 1.5 0 0 1 3 15.5v-9zM8 20h8',
	laptop: 'M4 6a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 6v9H4V6zM2 18h20',
	phone: 'M7.5 3h9A1.5 1.5 0 0 1 18 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3zM12 17.5h.01',
	tablet: 'M5.5 3.5h13A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V5a1.5 1.5 0 0 1 1.5-1.5zM12 17.5h.01',
	nas: 'M4 4h16v6H4zM4 14h16v6H4zM7.5 7h.01M7.5 17h.01',
	speaker: 'M7 3h10a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3zM12 7.5h.01M12 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
	thermometer: 'M14 14.8V5a2 2 0 0 0-4 0v9.8a3.5 3.5 0 1 0 4 0z',
	disk: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6zM4 15h16M8 17.5h.01',
	check: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 12.5l2.3 2.3 4.7-4.8',
	alert: 'M12 3L2.5 19.5h19L12 3zM12 9.5v4.5M12 17h.01',
	info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
	settings: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'
};

function el(tag, cls, text) {
	var n = document.createElement(tag);
	if (cls)
		n.className = cls;
	if (text != null)
		n.textContent = String(text);
	return n;
}

function add(parent, children) {
	children.forEach(function(n) {
		if (n)
			parent.appendChild(n);
	});
	return parent;
}

function setText(node, value) {
	var text = value == null ? '—' : String(value);
	if (node.textContent !== text)
		node.textContent = text;
}

function svgNode(tag, attrs) {
	var n = document.createElementNS(SVG_NS, tag);
	Object.keys(attrs || {}).forEach(function(k) {
		n.setAttribute(k, attrs[k]);
	});
	return n;
}

function icon(name, cls) {
	var svg = svgNode('svg', {
		viewBox: '0 0 24 24',
		'aria-hidden': 'true',
		class: 'mf-ico' + (cls ? ' ' + cls : '')
	});
	var d = ICONS[name] || (overlays.EXTRA_ICONS && overlays.EXTRA_ICONS[name]) || ICONS.info;
	svg.appendChild(svgNode('path', { d: d }));
	return svg;
}

function button(text, fn, cls, iconName) {
	var b = el('button', cls || 'mf-btn');
	b.type = 'button';
	if (iconName)
		b.appendChild(icon(iconName, 'mf-btn-ico'));
	b.appendChild(el('span', '', text));
	b.onclick = fn;
	return b;
}

function cardHeader(iconName, title, iconCls, extra) {
	var left = add(el('div', 'mf-card-title-left'), [
		iconName ? icon(iconName, 'mf-card-ico ' + (iconCls || '')) : null,
		el('h3', '', title)
	]);
	var head = add(el('div', 'mf-card-head'), [left]);
	if (extra)
		head.appendChild(extra);
	return head;
}

function formatUptime(v) {
	if (v == null)
		return '—';
	var d = Math.floor(v / 86400);
	var h = Math.floor((v % 86400) / 3600);
	var m = Math.floor((v % 3600) / 60);
	if (d > 0)
		return d + ' gün ' + h + ' sa';
	return h + ' sa ' + m + ' dk';
}

function formatClock(unixSec, withSeconds) {
	var d = new Date(unixSec * 1000);
	var hh = String(d.getHours()).padStart(2, '0');
	var mm = String(d.getMinutes()).padStart(2, '0');
	if (!withSeconds)
		return hh + ':' + mm;
	var ss = String(d.getSeconds()).padStart(2, '0');
	return hh + ':' + mm + ':' + ss;
}

function formatLastSeen(ts, nowSec) {
	if (!ts || !Number.isFinite(ts))
		return 'Yakın zamanda çevrimiçiydi';
	var diff = Math.max(0, (nowSec || Math.floor(Date.now() / 1000)) - ts);
	var d = new Date(ts * 1000);
	var hh = String(d.getHours()).padStart(2, '0');
	var mm = String(d.getMinutes()).padStart(2, '0');
	if (diff < 120)
		return 'Az önce çevrimdışı oldu';
	if (diff < 3600)
		return Math.floor(diff / 60) + ' dk önce · ' + hh + ':' + mm;
	if (diff < 86400)
		return Math.floor(diff / 3600) + ' sa önce · ' + hh + ':' + mm;
	var days = Math.floor(diff / 86400);
	if (days === 1)
		return 'Dün ' + hh + ':' + mm;
	return days + ' gün önce · ' + d.getDate() + '.' + (d.getMonth() + 1);
}

function guessDeviceIcon(name) {
	var s = String(name || '').toLowerCase();
	if (/tv|appletv|mitv|sony|lg|bravia|roku|firetv|chromecast/.test(s))
		return 'tv';
	if (/ps5|ps4|playstation|xbox|switch|nintendo|steamdeck/.test(s))
		return 'game';
	if (/camera|ipc|ezviz|tapo|imou|hikvision|dahua|cam\b/.test(s))
		return 'camera';
	if (/printer|epson|canon|brother|hp-?laser|hp-?desk|hp-?envy/.test(s))
		return 'printer';
	if (/gree|midea|haier|daikin|aircon|washer|fridge|hisense-?ac/.test(s))
		return 'ac';
	if (/docker|proxmox|pve|qemu|esxi|lxc|k8s|ubuntu|debian|centos|alpine|vm-/.test(s))
		return 'docker';
	if (/ipad|tablet|pad/.test(s))
		return 'tablet';
	if (/iphone|xiaomi|redmi|huawei|honor|oppo|vivo|oneplus|pixel|galaxy|phone|android/.test(s))
		return 'phone';
	if (/nas|synology|qnap|fnos|truenas|unraid|ds\d+/.test(s))
		return 'nas';
	if (/soundbox|homepod|echo|speaker|xiaoai|mi?ai/.test(s))
		return 'speaker';
	if (/router|openwrt|immortalwrt|mesh|ap-|ax\d+|be\d+/.test(s))
		return 'router';
	if (/lumi|aqara|mijia|yeelight|plug|sensor|esp|tuya|iot|smart/.test(s))
		return 'iot';
	if (/desktop|imac|workstation|win-|pc\b/.test(s))
		return 'desktop';
	if (/mac|macbook|laptop|thinkpad|surface|book/.test(s))
		return 'laptop';
	return 'devices';
}

function formatCores(n) {
	if (!n)
		return '';
	return n + ' Çekirdek';
}

function formatWanProto(proto) {
	var p = String(proto || '').toLowerCase();
	if (p === 'pppoe')
		return 'PPPoE';
	if (p === 'dhcp')
		return 'DHCP Dinamik';
	if (p === 'static')
		return 'Statik IP';
	if (p === 'dhcpv6')
		return 'DHCPv6';
	return p ? p.toUpperCase() : 'Bilinmeyen Protokol';
}

function formatHtmode(mode) {
	var s = String(mode || '').trim().toUpperCase();
	if (!s)
		return '';
	if (s === 'NOHT')
		return 'Temel Mod · 20 MHz';
	var m = s.match(/^(EHT|HE|VHT|HT)(\d+)/);
	if (m) {
		var genMap = { EHT: 'Wi-Fi 7', HE: 'Wi-Fi 6', VHT: 'Wi-Fi 5', HT: 'Wi-Fi 4' };
		return genMap[m[1]] + ' · ' + m[2] + ' MHz';
	}
	return mode;
}

function formatPortSpeed(speed, up) {
	if (!up)
		return 'Bağlı Değil';
	if (speed == null || speed <= 0)
		return 'Bağlı';
	if (speed >= 10000)
		return (speed / 1000).toFixed(0) + 'G';
	if (speed >= 1000)
		return (speed % 1000 === 0 ? (speed / 1000).toFixed(0) : (speed / 1000).toFixed(1)) + 'G';
	return speed + 'M';
}

function createPortSvg(media) {
	var svg = svgNode('svg', { viewBox: '0 0 28 24', 'aria-hidden': 'true', class: 'mf-port-svg' });
	if (media === 'usb') {
		svg.appendChild(svgNode('line', { x1: 14, y1: 19.5, x2: 14, y2: 5.5, stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
		svg.appendChild(svgNode('path', { d: 'M11.5 7.5L14 4.5l2.5 3', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('path', { d: 'M14 15.5l-5-3.2V9.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('circle', { cx: 9, cy: 9, r: 1.6, fill: 'currentColor' }));
		svg.appendChild(svgNode('path', { d: 'M14 13.5l5-2.6V9.2', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('rect', { x: 17.5, y: 7.4, width: 3, height: 3, rx: 0.6, fill: 'currentColor' }));
		svg.appendChild(svgNode('circle', { cx: 14, cy: 19.5, r: 2, fill: 'currentColor' }));
	} else if (media === 'sfp') {
		svg.appendChild(svgNode('rect', { x: 2, y: 4, width: 24, height: 16, rx: 2.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }));
		svg.appendChild(svgNode('rect', { x: 6, y: 8, width: 6, height: 8, rx: 1, fill: 'currentColor', opacity: '0.85' }));
		svg.appendChild(svgNode('rect', { x: 16, y: 8, width: 6, height: 8, rx: 1, fill: 'currentColor', opacity: '0.85' }));
		svg.appendChild(svgNode('line', { x1: 14, y1: 5, x2: 14, y2: 19, stroke: 'currentColor', 'stroke-width': 1.3, opacity: '0.5' }));
	} else {
		svg.appendChild(svgNode('path', {
			d: 'M4 5.5C4 4.4 4.9 3.5 6 3.5h16c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2h-3.5l-1.5 2.5h-6L9.5 17.5H6c-1.1 0-2-.9-2-2v-10z',
			fill: 'none',
			stroke: 'currentColor',
			'stroke-width': 1.8,
			'stroke-linejoin': 'round'
		}));
		[8.5, 11.5, 14.5, 17.5, 19.5].forEach(function(px) {
			svg.appendChild(svgNode('line', { x1: px, y1: 6.5, x2: px, y2: 11, stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
		});
	}
	return svg;
}

function createSparkline(values, colorVar) {
	var w = 60, h = 17;
	var svg = svgNode('svg', { viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden': 'true', class: 'mf-spark' });
	var pts = (values || []).filter(function(v) { return v != null && Number.isFinite(v); });
	if (pts.length < 2) {
		svg.appendChild(svgNode('line', {
			x1: 2,
			x2: w - 2,
			y1: h - 3,
			y2: h - 3,
			stroke: 'var(--mf-border)',
			'stroke-width': 1.4,
			'stroke-linecap': 'round'
		}));
		return svg;
	}
	var max = Math.max.apply(null, pts);
	if (max <= 0)
		max = 1;
	var d = '';
	pts.forEach(function(v, idx) {
		var x = 2 + (idx / (pts.length - 1)) * (w - 4);
		var y = (h - 2.5) - (v / max) * (h - 5);
		d += (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
	});
	svg.appendChild(svgNode('path', {
		d: d,
		fill: 'none',
		stroke: colorVar,
		'stroke-width': 1.6,
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round'
	}));
	return svg;
}

function buildDetailText(client) {
	var parts = ['MAC ' + client.mac, 'Durum ' + client.state];
	if (client.ipv6 && client.ipv6 !== client.ip)
		parts.push('IPv6 ' + client.ipv6);
	if (client.signal != null)
		parts.push('Kablosuz Sinyal ' + client.signal + ' dBm');
	parts.push('Hızlar 30 sn aralıkla tahmin edilir, donanım aktarımından etkilenebilir');
	return parts.join(' · ');
}

function createTrafficChart(container) {
	var state = { mode: 'line', samples: [], seconds: 300, start: 0, end: 0, max: 10, hoverX: null, barSig: null };
	var svg = svgNode('svg', { viewBox: '0 0 720 218', role: 'img', class: 'mf-chart-svg' });
	var tooltip = el('div', 'mf-chart-tip');
	tooltip.style.display = 'none';
	add(container, [svg, tooltip]);

	var X0 = 58, X1 = 706, W = X1 - X0, Y0 = 18, Y1 = 178, H = Y1 - Y0;
	function setAxisLeft(val) {
		X0 = val;
		W = X1 - X0;
	}

	// Build reusable defs & layers
	var defs = svgNode('defs');
	var gDown = svgNode('linearGradient', { id: 'mf-grad-down', x1: '0', y1: '0', x2: '0', y2: '1' });
	gDown.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.26' }));
	gDown.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.01' }));
	var gUp = svgNode('linearGradient', { id: 'mf-grad-up', x1: '0', y1: '0', x2: '0', y2: '1' });
	gUp.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.16' }));
	gUp.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.01' }));
	defs.appendChild(gDown);
	defs.appendChild(gUp);

	var gridLayer = svgNode('g');
	var areaLayer = svgNode('g');
	var lineLayer = svgNode('g');
	var axisLayer = svgNode('g');
	var hoverLayer = svgNode('g');

	var hoverLine = svgNode('line', { y1: Y0, y2: Y1, stroke: 'var(--mf-muted)', 'stroke-width': 1, 'stroke-dasharray': '3,3', opacity: '0.65' });
	var dotDown = svgNode('circle', { r: 4, fill: 'var(--mf-down)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
	var dotUp = svgNode('circle', { r: 4, fill: 'var(--mf-up)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
	hoverLayer.style.display = 'none';
	hoverLayer.appendChild(hoverLine);
	hoverLayer.appendChild(dotDown);
	hoverLayer.appendChild(dotUp);

	svg.appendChild(defs);
	svg.appendChild(gridLayer);
	svg.appendChild(areaLayer);
	svg.appendChild(lineLayer);
	svg.appendChild(axisLayer);
	svg.appendChild(hoverLayer);

	function calcY(bytesPerSec) {
		var mbps = Math.min(state.max, Math.max(0, (bytesPerSec || 0) * 8 / 1e6));
		return Y1 - (mbps / state.max) * H;
	}

	function updateHover(clientX) {
		if (state.mode !== 'line')
			return;
		var rect = svg.getBoundingClientRect();
		if (!rect.width)
			return;
		var svgX = ((clientX - rect.left) / rect.width) * 720;
		if (svgX < X0 || svgX > X1 || !state.samples.length) {
			hideHover();
			return;
		}
		var targetTime = state.start + ((svgX - X0) / W) * state.seconds;
		var best = null;
		var bestDist = Infinity;
		state.samples.forEach(function(s) {
			if (s.time < state.start || s.rx == null)
				return;
			var dist = Math.abs(s.time - targetTime);
			if (dist < bestDist) {
				bestDist = dist;
				best = s;
			}
		});
		if (!best || bestDist > Math.max(15, state.seconds / 25)) {
			hideHover();
			return;
		}
		var px = X0 + ((best.time - state.start) / state.seconds) * W;
		var yDown = calcY(best.rx);
		var yUp = calcY(best.tx);

		hoverLine.setAttribute('x1', px.toFixed(1));
		hoverLine.setAttribute('x2', px.toFixed(1));
		dotDown.setAttribute('cx', px.toFixed(1));
		dotDown.setAttribute('cy', yDown.toFixed(1));
		dotUp.setAttribute('cx', px.toFixed(1));
		dotUp.setAttribute('cy', yUp.toFixed(1));
		hoverLayer.style.display = '';

		tooltip.replaceChildren(
			el('div', 'mf-tip-time', formatClock(best.time, true)),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot down'), el('span', '', 'İndirme'), el('strong', '', core.rate(best.rx))]),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot up'), el('span', '', 'Yükleme'), el('strong', '', core.rate(best.tx))])
		);
		tooltip.style.display = '';
		var leftPct = (px / 720) * 100;
		tooltip.style.left = leftPct > 72 ? '' : (leftPct + '%');
		tooltip.style.right = leftPct > 72 ? ((100 - leftPct) + '%') : '';
		tooltip.classList.toggle('is-right', leftPct > 72);
	}

	function hideHover() {
		state.hoverX = null;
		hoverLayer.style.display = 'none';
		tooltip.style.display = 'none';
	}

	svg.addEventListener('mousemove', function(e) {
		if (state.mode !== 'line')
			return;
		state.hoverX = e.clientX;
		updateHover(e.clientX);
	});
	svg.addEventListener('mouseleave', hideHover);

	function niceByteCeiling(peakBytes) {
		if (peakBytes <= 0)
			return 10 * 1048576;
		var mb = peakBytes / 1048576;
		var steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1024, 2048, 5120, 10240, 20480, 51200, 102400];
		for (var i = 0; i < steps.length; i++) {
			if (mb <= steps[i])
				return steps[i] * 1048576;
		}
		return Math.ceil(mb / 102400) * 102400 * 1048576;
	}

	function formatAxisBytes(b) {
		if (b <= 0)
			return '0 MB';
		if (b >= 1073741824) {
			var g = b / 1073741824;
			return (g >= 10 ? Math.round(g) : g.toFixed(1)) + ' GB';
		}
		var m = b / 1048576;
		return (m >= 10 ? Math.round(m) : m.toFixed(1)) + ' MB';
	}

	function updateBars(mode, stats) {
		var rows = [];
		var labels = [];
		var tipTitles = [];
		var curIdx = -1;
		if (mode === 'today') {
			var hourly = (stats && Array.isArray(stats.hourly) && stats.hourly.length === 24) ? stats.hourly : [];
			curIdx = stats && stats.current_hour != null ? stats.current_hour : -1;
			for (var h = 0; h < 24; h++) {
				var pair = hourly[h] || [0, 0];
				var hh = String(h).padStart(2, '0');
				var hhNext = String((h + 1) % 24).padStart(2, '0');
				rows.push([pair[0] || 0, pair[1] || 0]);
				labels.push(h % 3 === 0 || h === 23 ? (hh + ':00') : '');
				tipTitles.push('Bugün ' + hh + ':00 - ' + hhNext + ':00');
			}
		} else {
			var dates = (stats && Array.isArray(stats.dates)) ? stats.dates : [];
			var daily = (stats && Array.isArray(stats.daily)) ? stats.daily : [];
			curIdx = 6;
			for (var d = 0; d < 7; d++) {
				var dp = daily[d] || [0, 0];
				var ds = dates[d] || '';
				rows.push([dp[0] || 0, dp[1] || 0]);
				labels.push(d === 6 ? 'Bugün' : (ds.length >= 10 ? ds.slice(5) : ds));
				tipTitles.push(d === 6 && ds ? ('Bugün · ' + ds.slice(5)) : (ds || ((d + 1) + '. Gün')));
			}
		}

		var sig = mode + '|' + curIdx + '|' + JSON.stringify(rows) + '|' + JSON.stringify(labels);
		if (state.mode === mode && state.barSig === sig)
			return;
		state.mode = mode;
		state.barSig = sig;
		hideHover();

		svg.setAttribute('aria-label', mode === 'today' ? 'Bugün saatlik toplam indirme/yükleme trafiği' : 'Son 7 gün günlük toplam indirme/yükleme trafiği');
		gridLayer.replaceChildren();
		areaLayer.replaceChildren();
		lineLayer.replaceChildren();
		axisLayer.replaceChildren();

		var peak = 0;
		rows.forEach(function(r) {
			if (r[0] > peak) peak = r[0];
			if (r[1] > peak) peak = r[1];
		});
		var maxBytes = niceByteCeiling(peak);
		setAxisLeft(formatAxisBytes(maxBytes).length >= 7 ? 62 : 58);

		for (var i = 0; i < 5; i++) {
			var y = Y0 + (i / 4) * H;
			gridLayer.appendChild(svgNode('line', {
				x1: X0, x2: X1, y1: y.toFixed(1), y2: y.toFixed(1),
				stroke: 'var(--mf-border)', 'stroke-dasharray': i === 4 ? '' : '3,3', 'stroke-width': 1
			}));
			var val = maxBytes * (1 - i / 4);
			var yt = svgNode('text', { x: X0 - 8, y: (y + 4).toFixed(1), 'font-size': 11, 'text-anchor': 'end', fill: 'var(--mf-muted)' });
			yt.textContent = formatAxisBytes(val);
			axisLayer.appendChild(yt);
		}

		var n = rows.length;
		var slotW = W / n;
		var barW = mode === 'today' ? Math.max(5, Math.min(9, slotW * 0.34)) : 18;
		var gapW = mode === 'today' ? 1.5 : 4;

		var hoverBg = svgNode('rect', {
			y: Y0 - 2,
			width: Math.max(10, slotW - 4).toFixed(1),
			height: (H + 4).toFixed(1),
			rx: 6,
			class: 'mf-bar-hover-bg'
		});
		hoverBg.style.display = 'none';
		areaLayer.appendChild(hoverBg);

		function showSlot(idx, cx, rx, tx) {
			hoverBg.setAttribute('x', (X0 + slotW * idx + 2).toFixed(1));
			hoverBg.style.display = '';
			tooltip.replaceChildren(
				el('div', 'mf-tip-time', tipTitles[idx]),
				add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot down'), el('span', '', 'İndirme'), el('strong', '', core.bytes(rx))]),
				add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot up'), el('span', '', 'Yükleme'), el('strong', '', core.bytes(tx))]),
				add(el('div', 'mf-tip-row mf-tip-total'), [el('span', '', 'Toplam'), el('strong', '', core.bytes(rx + tx))])
			);
			tooltip.style.display = '';
			var leftPct = (cx / 720) * 100;
			tooltip.style.left = leftPct > 68 ? '' : (leftPct + '%');
			tooltip.style.right = leftPct > 68 ? ((100 - leftPct) + '%') : '';
			tooltip.classList.toggle('is-right', leftPct > 68);
		}

		rows.forEach(function(pair, idx) {
			var rx = pair[0], tx = pair[1];
			var cx = X0 + slotW * (idx + 0.5);
			var rxH = rx > 0 ? Math.max(3, (rx / maxBytes) * H) : 2;
			var txH = tx > 0 ? Math.max(3, (tx / maxBytes) * H) : 2;
			var g = svgNode('g', { class: 'mf-bar-hover-slot' });

			g.appendChild(svgNode('rect', {
				x: (cx - barW - gapW / 2).toFixed(1),
				y: (Y1 - rxH).toFixed(1),
				width: barW.toFixed(1),
				height: rxH.toFixed(1),
				rx: mode === 'today' ? 2 : 4,
				fill: rx > 0 ? 'var(--mf-down)' : 'var(--mf-border)',
				opacity: rx > 0 ? '0.92' : '0.45'
			}));
			g.appendChild(svgNode('rect', {
				x: (cx + gapW / 2).toFixed(1),
				y: (Y1 - txH).toFixed(1),
				width: barW.toFixed(1),
				height: txH.toFixed(1),
				rx: mode === 'today' ? 2 : 4,
				fill: tx > 0 ? 'var(--mf-up)' : 'var(--mf-border)',
				opacity: tx > 0 ? '0.88' : '0.45'
			}));

			if (labels[idx]) {
				var xl = svgNode('text', {
					x: cx.toFixed(1),
					y: 204,
					'font-size': 11,
					'text-anchor': 'middle',
					fill: idx === curIdx ? 'var(--mf-ink)' : 'var(--mf-muted)',
					'font-weight': idx === curIdx ? '650' : '400'
				});
				xl.textContent = labels[idx];
				axisLayer.appendChild(xl);
			}

			var hit = svgNode('rect', {
				x: (X0 + slotW * idx).toFixed(1),
				y: Y0 - 4,
				width: slotW.toFixed(1),
				height: H + 30,
				fill: 'transparent'
			});
			hit.addEventListener('mouseenter', function() { showSlot(idx, cx, rx, tx); });
			hit.addEventListener('click', function() { showSlot(idx, cx, rx, tx); });
			g.appendChild(hit);
			lineLayer.appendChild(g);
		});

		if (peak <= 0) {
			var emptyNote = svgNode('text', { x: 380, y: 102, 'font-size': 12, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
			emptyNote.textContent = mode === 'today' ? 'Bugünkü saatlik sayım başlatıldı, trafikle birikir' : '7 günlük sayım başlatıldı, trafikle birikir';
			axisLayer.appendChild(emptyNote);
		}

		svg.onmouseleave = function() {
			hoverBg.style.display = 'none';
			tooltip.style.display = 'none';
		};
	}

	function update(samples, seconds) {
		state.mode = 'line';
		state.barSig = null;
		svg.onmouseleave = null;
		state.samples = samples;
		state.seconds = seconds;
		svg.setAttribute('aria-label', 'Son ' + (seconds / 60) + ' dakika indirme/yükleme grafiği');

		gridLayer.replaceChildren();
		areaLayer.replaceChildren();
		lineLayer.replaceChildren();
		axisLayer.replaceChildren();

		var valid = samples.filter(function(s) { return s.rx != null; });
		if (!valid.length) {
			var emptyText = svgNode('text', { x: 360, y: 108, 'font-size': 13, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
			emptyText.textContent = 'Canlı trafik toplanıyor…';
			axisLayer.appendChild(emptyText);
			hideHover();
			return;
		}

		var end = samples[samples.length - 1].time;
		var start = end - seconds;
		var inWindow = valid.filter(function(s) { return s.time >= start; });
		var peakBytes = inWindow.length
			? Math.max.apply(null, inWindow.map(function(s) { return Math.max(s.rx || 0, s.tx || 0); }))
			: 0;
		var peakMbps = peakBytes * 8 / 1e6;
		var max = peakMbps <= 0.5 ? 1
			: peakMbps <= 2 ? 2
			: peakMbps <= 5 ? 5
			: peakMbps <= 10 ? 10
			: peakMbps <= 100 ? Math.ceil(peakMbps / 10) * 10
			: peakMbps <= 400 ? Math.ceil(peakMbps / 40) * 40
			: Math.ceil(peakMbps / 100) * 100;

		state.start = start;
		state.end = end;
		state.max = max;
		setAxisLeft(max >= 1000 ? 62 : (max >= 100 ? 65 : 58));

		// Horizontal dashed grid + Y labels
		for (var i = 0; i < 5; i++) {
			var y = Y0 + (i / 4) * H;
			gridLayer.appendChild(svgNode('line', {
				x1: X0,
				x2: X1,
				y1: y.toFixed(1),
				y2: y.toFixed(1),
				stroke: 'var(--mf-border)',
				'stroke-dasharray': i === 4 ? '' : '3,3',
				'stroke-width': 1
			}));
			var labelVal = max * (1 - i / 4);
			var labelText;
			if (labelVal >= 1000) {
				var gbps = labelVal / 1000;
				labelText = (gbps >= 10 ? Math.round(gbps) : gbps.toFixed(1).replace(/\.0$/, '')) + ' Gbps';
			} else {
				labelText = (max <= 2 ? labelVal.toFixed(1) : Math.round(labelVal)) + ' Mbps';
			}
			var t = svgNode('text', { x: X0 - 8, y: (y + 4).toFixed(1), 'font-size': 11, 'text-anchor': 'end', fill: 'var(--mf-muted)' });
			t.textContent = labelText;
			axisLayer.appendChild(t);
		}

		// Split into continuous segments and render area + stroke
		var gapLimit = Math.max(15, seconds / 20);
		['rx', 'tx'].forEach(function(key) {
			var segments = [];
			var seg = [];
			samples.forEach(function(s) {
				if (s.time < start || s[key] == null) {
					if (seg.length) {
						segments.push(seg);
						seg = [];
					}
					return;
				}
				if (seg.length && (s.time - seg[seg.length - 1].time) > gapLimit) {
					segments.push(seg);
					seg = [];
				}
				seg.push(s);
			});
			if (seg.length)
				segments.push(seg);

			segments.forEach(function(pts) {
				var lineD = '';
				var firstX = 0, lastX = 0;
				pts.forEach(function(s, idx) {
					var x = X0 + ((s.time - start) / seconds) * W;
					var y = calcY(s[key]);
					if (idx === 0)
						firstX = x;
					lastX = x;
					lineD += (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
				});
				if (pts.length >= 2) {
					var areaD = lineD + 'L' + lastX.toFixed(1) + ',' + Y1 + 'L' + firstX.toFixed(1) + ',' + Y1 + 'Z';
					areaLayer.appendChild(svgNode('path', {
						d: areaD,
						fill: key === 'rx' ? 'url(#mf-grad-down)' : 'url(#mf-grad-up)'
					}));
				}
				lineLayer.appendChild(svgNode('path', {
					d: lineD,
					fill: 'none',
					stroke: key === 'rx' ? 'var(--mf-down)' : 'var(--mf-up)',
					'stroke-width': 2.2,
					'stroke-linejoin': 'round',
					'stroke-linecap': 'round'
				}));
			});
		});

		// X-axis clock labels
		var ticks = 5;
		for (var k = 0; k <= ticks; k++) {
			var txPos = X0 + (k / ticks) * W;
			var ts = Math.round(start + (k / ticks) * seconds);
			var anchor = k === 0 ? 'start' : (k === ticks ? 'end' : 'middle');
			var xLabel = svgNode('text', {
				x: txPos.toFixed(1),
				y: 204,
				'font-size': 11,
				'text-anchor': anchor,
				fill: 'var(--mf-muted)'
			});
			xLabel.textContent = formatClock(ts, false);
			axisLayer.appendChild(xLabel);
		}

		if (state.hoverX != null)
			updateHover(state.hoverX);
	}

	return { update: update, updateBars: updateBars };
}

function mount(root, api) {
	var deviceBase = null;
	var fallbackDeviceRates = {};
	var last = null;
	var lastWanDevice = null;
	var selectedWanName = null;
	var samples = [];
	var trafficView = '15m'; // '15m' | 'today' | '7d'
	var showAllDevices = false;
	var clientTabMode = 'online'; // 'online' | 'offline'
	var trafficPeriodMode = 'today'; // 'today' | 'period' (month)
	var stopped = false;
	var busy = false;
	var first = true;
	var needHistory = true;
	var lastTickTime = 0;
	var timer = null;
	var latest = null;
	var errorText = '';
	var ui = null;
	var rowMap = new Map();
	var latestDeviceList = [];
	var allDeviceList = [];
	var selectedMac = null;
	var connModal = null;
	var deviceDrawer = null;
	var updateChecked = false;
	var updateModal = null;
	var settingsModal = null;
	var settingsEpoch = 0;
	var latestUpdateInfo = null;

	var css = document.createElement('link');
	css.rel = 'stylesheet';
	css.href = (typeof L !== 'undefined' ? L.resource() : '/resources') + '/maofan/dashboard.css?v=' + VERSION + '-5';
	document.head.appendChild(css);
	root.classList.add('mf-dashboard');

	var observer = new MutationObserver(function() {
		if (!root.isConnected && !first)
			cleanup();
	});
	observer.observe(document.body, { childList: true, subtree: true });

	function onKeyDown(ev) {
		if (ev.key === 'Escape') {
			if (settingsModal && settingsModal.isOpen())
				settingsModal.close();
			else if (updateModal && updateModal.isOpen())
				updateModal.close();
			else if (connModal && connModal.isOpen())
				connModal.close();
			else if (deviceDrawer && deviceDrawer.isOpen())
				deviceDrawer.close();
		}
	}
	document.addEventListener('keydown', onKeyDown);

	function onVisibilityChange() {
		if (stopped || document.hidden)
			return;
		var nowSec = Math.floor(Date.now() / 1000);
		if (lastTickTime && (nowSec - lastTickTime) > 15)
			needHistory = true;
		schedule(100);
	}
	document.addEventListener('visibilitychange', onVisibilityChange);

	function onOpenSettingsEvent(ev) {
		if (ev && typeof ev.preventDefault === 'function')
			ev.preventDefault();
		if (settingsModal)
			settingsModal.open();
	}
	window.addEventListener('maofan-open-settings', onOpenSettingsEvent);

	function cleanup() {
		stopped = true;
		clearTimeout(timer);
		observer.disconnect();
		document.removeEventListener('visibilitychange', onVisibilityChange);
		document.removeEventListener('keydown', onKeyDown);
		window.removeEventListener('maofan-open-settings', onOpenSettingsEvent);
		if (settingsModal)
			settingsModal.close();
		if (updateModal)
			updateModal.close();
		if (connModal)
			connModal.close();
		if (deviceDrawer)
			deviceDrawer.close();
	}

	function normalizeUpdatePayload(raw) {
		if (!raw || typeof raw !== 'object')
			return null;
		var ver = String(raw.version || raw.tag_name || '').trim().replace(/^v/i, '');
		if (!ver)
			return null;
		var notes = [];
		if (Array.isArray(raw.notes)) {
			notes = raw.notes.filter(Boolean).map(String);
		} else if (typeof raw.body === 'string' && raw.body.trim()) {
			notes = raw.body.split(/\r?\n/).map(function(line) {
				return line.replace(/^\s*[-*•]\s*/, '').trim();
			}).filter(Boolean).slice(0, 8);
		}
		var date = String(raw.date || (raw.published_at ? String(raw.published_at).slice(0, 10) : '') || '').trim();
		var releaseUrl = String(raw.release_url || raw.html_url || '').trim();
		return {
			version: ver,
			date: date,
			notes: notes,
			release_url: /^https:\/\/github\.com\/Nuilas\/luci-mao(\/|$)/i.test(releaseUrl) ? releaseUrl : '',
			install_cmd: ''
		};
	}

	function copyText(text) {
		var str = String(text || '');
		if (!str)
			return Promise.resolve(false);
		function fallbackCopy() {
			try {
				var ta = document.createElement('textarea');
				ta.value = str;
				ta.setAttribute('readonly', '');
				ta.style.position = 'fixed';
				ta.style.top = '0';
				ta.style.left = '-9999px';
				ta.style.fontSize = '16px';
				ta.style.opacity = '0';
				document.body.appendChild(ta);
				ta.focus({ preventScroll: true });
				ta.select();
				ta.setSelectionRange(0, str.length);
				var ok = false;
				try {
					ok = document.execCommand('copy');
				} catch (e) {
					ok = false;
				}
				document.body.removeChild(ta);
				return ok;
			} catch (e) {
				return false;
			}
		}
		if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
			return navigator.clipboard.writeText(str).then(function() {
				return true;
			}).catch(function() {
				return fallbackCopy();
			});
		}
		return Promise.resolve(fallbackCopy());
	}

	function selectElementText(node) {
		try {
			var range = document.createRange();
			range.selectNodeContents(node);
			var sel = window.getSelection();
			if (sel) {
				sel.removeAllRanges();
				sel.addRange(range);
			}
		} catch (e) {}
	}

	function createUpdateModal() {
		var openState = false;
		var currentInfo = null;
		var upgrading = false;
		var pollTimer = null;
		var reloadTimer = null;
		var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
		backdrop.style.display = 'none';

		var modal = el('div', 'mf-modal mf-update-modal');
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', 'Yeni Sürüm Bulundu');

		var titleEl = el('h3', '', 'Yeni Sürüm Bulundu');
		var closeBtn = el('button', 'mf-icon-btn');
		closeBtn.type = 'button';
		closeBtn.setAttribute('aria-label', 'Kapat');
		closeBtn.appendChild(icon('close', 'mf-ico'));
		var head = add(el('div', 'mf-modal-head'), [
			add(el('div', 'mf-modal-title-wrap'), [titleEl]),
			closeBtn
		]);

		var verBadge = el('span', 'mf-badge-sm ok', '');
		var dateEl = el('span', 'mf-note', '');
		var notesList = el('ul', 'mf-upd-notes');

		var directNote = el('p', 'mf-set-hint', 'Paketler doğrudan GitHub Releases üzerinden indirilir ve SHA-256 ile doğrulanır.');

		var upgStageEl = el('span', 'mf-upg-stage', '');
		var upgPctEl = el('strong', 'mf-upg-pct', '0%');
		var upgFillEl = el('div', 'mf-bar-fill mf-bar-down');
		var upgLogEl = el('pre', 'mf-upg-log', '');
		var upgBox = add(el('div', 'mf-upg-box'), [
			add(el('div', 'mf-upg-head'), [upgStageEl, upgPctEl]),
			add(el('div', 'mf-bar-track mf-upg-bar'), [upgFillEl]),
			upgLogEl
		]);
		upgBox.style.display = 'none';

		var cmdLabel = el('div', 'mf-upg-cmd-label', 'Veya SSH ile manuel güncelleyin:');
		var cmdBox = el('div', 'mf-upd-cmd-box');
		var cmdCode = el('code', 'mf-upd-cmd-code', '');
		var copyCmdBtn = el('button', 'mf-btn mf-btn-xs', 'Kopyala');
		copyCmdBtn.type = 'button';
		add(cmdBox, [cmdCode, copyCmdBtn]);
		var cmdWrap = add(el('div', 'mf-upg-cmd-wrap'), [cmdLabel, cmdBox]);
		cmdWrap.style.display = 'none';

		var body = add(el('div', 'mf-upd-body'), [
			add(el('div', 'mf-upd-meta'), [verBadge, dateEl]),
			notesList,
			directNote,
			upgBox,
			cmdWrap
		]);

		var ignoreBtn = el('button', 'mf-btn mf-btn-sm', 'Bu Sürümü Yoksay');
		ignoreBtn.type = 'button';
		var goLink = el('a', 'mf-btn mf-btn-sm mf-upd-go', 'Sürüm Sayfası ↗');
		goLink.target = '_blank';
		goLink.rel = 'noreferrer';
		var upgBtn = el('button', 'mf-btn mf-btn-sm mf-primary', 'Şimdi Güncelle');
		upgBtn.type = 'button';
		var foot = add(el('div', 'mf-upd-foot mf-upg-foot'), [
			add(el('div', 'mf-upg-foot-left'), [ignoreBtn, goLink]),
			upgBtn
		]);

		add(modal, [head, body, foot]);
		backdrop.appendChild(modal);
		root.appendChild(backdrop);

		function stopPolling() {
			clearTimeout(pollTimer);
			pollTimer = null;
		}

		function setUpgradingUI(active) {
			upgrading = !!active;
			ignoreBtn.disabled = upgrading;
			upgBtn.disabled = upgrading;
		}

		function renderUpgradeState(st) {
			if (!st || st.state === 'idle')
				return;
			upgBox.style.display = '';
			var pct = Math.max(0, Math.min(100, Number(st.percent) || 0));
			setText(upgStageEl, st.message || (st.state === 'running' ? 'Çevrimiçi güncelleme uygulanıyor…' : ''));
			setText(upgPctEl, pct + '%');
			upgFillEl.style.width = pct + '%';
			if (st.log) {
				upgLogEl.textContent = st.log;
				upgLogEl.style.display = '';
				upgLogEl.scrollTop = upgLogEl.scrollHeight;
			} else {
				upgLogEl.style.display = 'none';
			}

			if (st.state === 'running') {
				setUpgradingUI(true);
				upgBox.className = 'mf-upg-box is-running';
				upgFillEl.className = 'mf-bar-fill mf-bar-down';
				setText(upgBtn, 'Güncelleniyor…');
				clearTimeout(pollTimer);
				pollTimer = setTimeout(pollUpgradeStatus, 1000);
			} else if (st.state === 'done') {
				stopPolling();
				setUpgradingUI(false);
				upgBox.className = 'mf-upg-box is-done';
				upgFillEl.className = 'mf-bar-fill mf-bar-ok';
				upgFillEl.style.width = '100%';
				setText(upgPctEl, '100%');
				setText(upgBtn, 'Sayfayı Yenile');
				upgBtn.onclick = function() {
					clearTimeout(reloadTimer);
					window.location.reload();
				};
				try {
					localStorage.removeItem('maofan-update-cache');
					localStorage.removeItem('maofan-update-dismissed');
				} catch (e) {}
				clearTimeout(reloadTimer);
				reloadTimer = setTimeout(function() {
					window.location.reload();
				}, 3200);
			} else if (st.state === 'error') {
				stopPolling();
				setUpgradingUI(false);
				upgBox.className = 'mf-upg-box is-err';
				upgFillEl.className = 'mf-bar-fill mf-bar-danger';
				setText(upgBtn, 'Tekrar Dene');
				upgBtn.onclick = startOnlineUpgrade;
			}
		}

		async function pollUpgradeStatus() {
			if (!openState || !api.upgradeStatus)
				return;
			try {
				var st = await api.upgradeStatus();
				if (!openState)
					return;
				if (st && st.ok !== false)
					renderUpgradeState(st);
			} catch (e) {
				if (upgrading && openState) {
					// During rpcd reload right at completion, keep polling gently
					clearTimeout(pollTimer);
					pollTimer = setTimeout(pollUpgradeStatus, 1500);
				}
			}
		}

		async function startOnlineUpgrade() {
			if (upgrading || !api.upgradeStart)
				return;
			clearTimeout(reloadTimer);
			setUpgradingUI(true);
			upgBox.style.display = '';
			upgBox.className = 'mf-upg-box is-running';
			upgFillEl.className = 'mf-bar-fill mf-bar-down';
			upgFillEl.style.width = '8%';
			setText(upgPctEl, '8%');
			setText(upgStageEl, 'Arka plan güncelleme görevi başlatılıyor…');
			upgLogEl.textContent = '';
			upgLogEl.style.display = 'none';
			setText(upgBtn, 'Güncelleniyor…');
			try {
				var res = await api.upgradeStart({
					use_mirror: false,
					target: (currentInfo && currentInfo.version) ? currentInfo.version : ''
				});
				if (!res || res.ok === false)
					throw Error((res && res.error) || 'Güncelleme başlatılamadı');
				clearTimeout(pollTimer);
				pollTimer = setTimeout(pollUpgradeStatus, 700);
			} catch (e) {
				renderUpgradeState({
					state: 'error',
					percent: 0,
					message: 'Başlatma hatası: ' + (e.message || e),
					log: ''
				});
			}
		}

		upgBtn.onclick = startOnlineUpgrade;

		function close() {
			if (!openState)
				return;
			openState = false;
			stopPolling();
			backdrop.classList.remove('is-open');
			setTimeout(function() {
				if (!openState)
					backdrop.style.display = 'none';
			}, 180);
		}

		closeBtn.onclick = close;
		backdrop.onclick = function(ev) {
			if (ev.target === backdrop && !upgrading)
				close();
		};

		copyCmdBtn.onclick = function() {
			var txt = cmdCode.textContent || '';
			if (!txt)
				return;
			copyText(txt).then(function(ok) {
				if (ok) {
					setText(copyCmdBtn, 'Kopyalandı ✓');
				} else {
					selectElementText(cmdCode);
					setText(copyCmdBtn, 'Elle kopyalayın');
				}
				setTimeout(function() { setText(copyCmdBtn, 'Kopyala'); }, 1800);
			});
		};

		ignoreBtn.onclick = function() {
			if (latestUpdateInfo && latestUpdateInfo.version) {
				try { localStorage.setItem('maofan-update-dismissed', latestUpdateInfo.version); } catch (e) {}
			}
			if (ui && ui.updatePill)
				ui.updatePill.style.display = 'none';
			close();
		};

		return {
			open: function(info) {
				if (!info)
					return;
				currentInfo = info;
				var canOnline = !!(api.upgradeStart && api.upgradeStatus);
				directNote.style.display = canOnline ? '' : 'none';
				upgBtn.style.display = canOnline ? '' : 'none';
				if (!upgrading) {
					upgBox.style.display = 'none';
					setText(upgBtn, 'Şimdi Güncelle');
					upgBtn.onclick = startOnlineUpgrade;
				}
				setText(verBadge, 'v' + VERSION + ' → v' + info.version);
				setText(dateEl, info.date ? ('Yayınlanma: ' + info.date) : '');
				var lis = (info.notes && info.notes.length ? info.notes : ['Arayüz iyileştirmeleri ve hata düzeltmeleri içerir.']).map(function(item) {
					return el('li', '', item);
				});
				notesList.replaceChildren.apply(notesList, lis);
				if (info.install_cmd) {
					setText(cmdCode, info.install_cmd);
					cmdWrap.style.display = '';
				} else {
					cmdWrap.style.display = 'none';
				}
				if (info.release_url) {
					goLink.href = info.release_url;
					goLink.style.display = '';
				} else {
					goLink.style.display = 'none';
				}
				openState = true;
				backdrop.style.display = 'flex';
				requestAnimationFrame(function() {
					backdrop.classList.add('is-open');
				});
				if (canOnline) {
					api.upgradeStatus().then(function(st) {
						if (openState && st && st.state === 'running')
							renderUpgradeState(st);
					}).catch(function() {});
				}
			},
			close: close,
			isOpen: function() { return openState; }
		};
	}

	function createSettingsModal() {
		var openState = false;
		var saving = false;
		var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
		backdrop.style.display = 'none';
		var modal = el('div', 'mf-modal mf-update-modal mf-set-modal');
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', 'MaoFan Tema ve Pano Ayarları');

		var closeBtn = el('button', 'mf-icon-btn');
		closeBtn.type = 'button';
		closeBtn.setAttribute('aria-label', 'Kapat');
		closeBtn.appendChild(icon('close', 'mf-ico'));
		var head = add(el('div', 'mf-modal-head'), [
			add(el('div', 'mf-modal-title-wrap'), [
				icon('settings', 'mf-ico'),
				el('h3', '', 'MaoFan Tema ve Pano Ayarları')
			]),
			closeBtn
		]);

		var wanSelect = el('select', 'mf-set-input');
		var wanCustomInput = el('input', 'mf-set-input mf-set-sub-input');
		wanCustomInput.type = 'text';
		wanCustomInput.placeholder = 'örn. wan1,wan2 veya eth0 arabirim adı';
		wanCustomInput.style.display = 'none';
		var wanHint = el('p', 'mf-set-hint', 'Tek/çoklu WAN otomatik algılanır, yan yönlendiricide LAN seçilir veya arabirim elle girilebilir.');

		wanSelect.onchange = function() {
			wanCustomInput.style.display = wanSelect.value === '__custom__' ? '' : 'none';
		};

		var navSelect = el('select', 'mf-set-input');
		[
			['side', 'Sol Kenar Çubuğu (Varsayılan, 68px daraltılabilir)'],
			['top', 'Üst Gezinme Çubuğu (Masaüstü yatay menü, tam genişlik)']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			navSelect.appendChild(o);
		});

		var tempSelect = el('select', 'mf-set-input');
		[
			['grid', 'Yan Yana İki Sütun (Varsayılan, kompakt)'],
			['stack', 'Dikey Hizalı (CPU / Bellek / Depolama ile aynı genişlik)']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			tempSelect.appendChild(o);
		});

		var brandInput = el('input', 'mf-set-input');
		brandInput.type = 'text';
		brandInput.maxLength = 48;
		brandInput.placeholder = 'Boş bırakılırsa sistem adını kullanır (örn. OpenWrt)';

		var wpSelect = el('select', 'mf-set-input');
		[
			['gradient', 'Yerleşik Akışkan Gradyan (Varsayılan, sıfır ağ isteği)'],
			['local', 'Yerel Dizin (/www/luci-static/maofan/background/)']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			wpSelect.appendChild(o);
		});

		var updCheck = document.createElement('input');
		updCheck.type = 'checkbox';
		updCheck.className = 'mf-set-checkbox';
		var updLabel = add(el('label', 'mf-set-check-row'), [
			updCheck,
			el('span', '', 'GitHub sürüm güncelleme kontrolü (24 saatte bir)')
		]);

		var msgEl = el('div', 'mf-set-msg', '');
		msgEl.style.display = 'none';

		function makeField(title, nodes) {
			var f = el('div', 'mf-set-field');
			f.appendChild(el('label', 'mf-set-label', title));
			nodes.forEach(function(n) { f.appendChild(n); });
			return f;
		}

		var body = add(el('div', 'mf-upd-body mf-set-body'), [
			makeField('İzlenen Dış Bağlantı Arabirimi', [wanSelect, wanCustomInput, wanHint]),
			makeField('Gezinme Çubuğu Konumu', [navSelect]),
			makeField('Sıcaklık Görünümü', [tempSelect]),
			makeField('Özel Marka Başlığı', [brandInput]),
			makeField('Giriş Sayfası Duvar Kağıdı', [wpSelect]),
			updLabel,
			msgEl
		]);

		var verMeta = el('span', 'mf-set-ver', 'v' + VERSION);
		var ghSvg = svgNode('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', class: 'mf-gh-ico' });
		ghSvg.appendChild(svgNode('path', {
			fill: 'currentColor',
			d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z'
		}));
		var ghLink = el('a', 'mf-set-link mf-set-gh');
		ghLink.href = 'https://github.com/Nuilas/luci-mao';
		ghLink.target = '_blank';
		ghLink.rel = 'noreferrer';
		ghLink.title = 'GitHub Proje Sayfası';
		ghLink.setAttribute('aria-label', 'GitHub Proje Sayfası');
		ghLink.appendChild(ghSvg);

		var checkUpdBtn = el('button', 'mf-set-link-btn', 'Güncellemeleri Denetle');
		checkUpdBtn.type = 'button';
		var footMeta = add(el('div', 'mf-set-foot-meta'), [
			add(el('span', 'mf-set-ver-group'), [ghLink, verMeta]),
			el('span', 'mf-set-sep', '·'),
			checkUpdBtn
		]);

		var cancelBtn = el('button', 'mf-btn mf-btn-sm', 'İptal');
		cancelBtn.type = 'button';
		var saveBtn = el('button', 'mf-btn mf-btn-sm mf-primary', 'Kaydet ve Uygula');
		saveBtn.type = 'button';
		var foot = add(el('div', 'mf-upd-foot mf-set-foot'), [
			footMeta,
			add(el('div', 'mf-set-foot-actions'), [cancelBtn, saveBtn])
		]);

		checkUpdBtn.onclick = async function() {
			if (checkUpdBtn.disabled)
				return;
			checkUpdBtn.disabled = true;
			setText(checkUpdBtn, 'Denetleniyor…');
			setMsg('', false);
			try {
				var updUrl = (latest && latest.update && latest.update.url) || 'https://api.github.com/repos/Nuilas/luci-mao/releases/latest';
				var info = await fetchUpdateInfo(updUrl);
				if (!info)
					throw Error('Sürüm bilgisi ayrıştırılamadı');
				if (core.compareVersion(info.version, VERSION) > 0) {
					try { localStorage.removeItem('maofan-update-dismissed'); } catch (e) {}
					applyUpdateInfo(info);
					close();
					if (updateModal)
						updateModal.open(info);
				} else {
					setMsg('Güncel sürüm kullanılıyor: v' + VERSION, false);
				}
			} catch (e) {
				setMsg('Güncelleme denetlenemedi, internet bağlantınızı kontrol edin', true);
			} finally {
				checkUpdBtn.disabled = false;
				setText(checkUpdBtn, 'Güncellemeleri Denetle');
			}
		};

		add(modal, [head, body, foot]);
		backdrop.appendChild(modal);
		root.appendChild(backdrop);

		function close() {
			if (!openState)
				return;
			openState = false;
			backdrop.classList.remove('is-open');
			setTimeout(function() {
				if (!openState)
					backdrop.style.display = 'none';
			}, 180);
		}

		function populateWanOptions(curWan, ifaces) {
			wanSelect.replaceChildren();
			var known = {};
			function addOpt(val, label) {
				if (known[val])
					return;
				known[val] = true;
				var o = document.createElement('option');
				o.value = val;
				o.textContent = label;
				wanSelect.appendChild(o);
			}
			addOpt('auto', 'Otomatik Algıla (Önerilen: Tek/Çoklu WAN ve Yan Yönlendirici)');
			(ifaces || []).forEach(function(it) {
				if (!it || !it.name)
					return;
				var meta = [];
				if (it.proto) meta.push(formatWanProto(it.proto));
				meta.push(it.up ? 'Çevrimiçi' : 'Bağlı Değil');
				var suffix = it.name === 'lan' ? ('(Yan Yönlendirici · ' + meta.join(' / ') + ')') : ('(' + meta.join(' / ') + ')');
				addOpt(it.name, it.name + ' ' + suffix);
			});
			addOpt('lan', 'lan (Zorunlu Yan Yönlendirici Modu)');
			addOpt('__custom__', 'Özel çoklu arabirim listesi (örn. wan1,wan2)…');

			var val = String(curWan || 'auto').trim() || 'auto';
			if (known[val] && val !== '__custom__') {
				wanSelect.value = val;
				wanCustomInput.value = '';
				wanCustomInput.style.display = 'none';
			} else {
				wanSelect.value = '__custom__';
				wanCustomInput.value = val;
				wanCustomInput.style.display = '';
			}
		}

		function setMsg(text, isErr) {
			if (!text) {
				msgEl.style.display = 'none';
				return;
			}
			msgEl.className = 'mf-set-msg ' + (isErr ? 'is-err' : 'is-ok');
			setText(msgEl, text);
			msgEl.style.display = '';
		}

		closeBtn.onclick = close;
		cancelBtn.onclick = close;
		backdrop.onclick = function(ev) {
			if (ev.target === backdrop)
				close();
		};

		saveBtn.onclick = async function() {
			if (saving || !api.settingsSave)
				return;
			var wanVal = wanSelect.value === '__custom__'
				? String(wanCustomInput.value || '').trim()
				: wanSelect.value;
			if (!wanVal)
				wanVal = 'auto';
			saving = true;
			saveBtn.disabled = true;
			setText(saveBtn, 'Kaydediliyor…');
			setMsg('', false);
			try {
				var res = await api.settingsSave({
					wan: wanVal,
					nav_layout: navSelect.value === 'top' ? 'top' : 'side',
					temp_layout: tempSelect.value === 'stack' ? 'stack' : 'grid',
					brand_title: String(brandInput.value || '').trim(),
					wallpaper_mode: wpSelect.value || 'gradient',
					update_check: !!updCheck.checked
				});
				if (!res || res.ok === false)
					throw Error((res && res.error) || 'Kaydedilemedi');
				settingsEpoch++;
				setMsg('Kaydedildi ve uygulandı' + (res.restarted ? ', veriler yeniden toplanıyor…' : ''), false);
				if (res.settings) {
					if (latest)
						latest.settings = Object.assign({}, latest.settings || {}, res.settings);
					if (res.settings.nav_layout === 'top') {
						document.documentElement.setAttribute('data-nav', 'top');
						document.querySelectorAll('#topmenu li.mf-branch.mf-open').forEach(function(b) {
							b.classList.remove('mf-open');
						});
					} else {
						document.documentElement.removeAttribute('data-nav');
					}
					if (typeof res.settings.brand_title === 'string' && res.settings.brand_title) {
						document.querySelectorAll('.mf-brand-name').forEach(function(n) {
							setText(n, res.settings.brand_title);
						});
					}
					if (latest)
						updateView(latest);
				}
				selectedWanName = null;
				needHistory = true;
				samples = [];
				schedule(300);
				setTimeout(close, 700);
			} catch (e) {
				setMsg('Kaydetme hatası: ' + (e.message || e), true);
			} finally {
				saving = false;
				saveBtn.disabled = false;
				setText(saveBtn, 'Kaydet ve Uygula');
			}
		};

		return {
			open: function() {
				var st = (latest && latest.settings) || {};
				populateWanOptions(st.wan || 'auto', st.interfaces || []);
				navSelect.value = st.nav_layout === 'top' ? 'top' : 'side';
				tempSelect.value = st.temp_layout === 'stack' ? 'stack' : 'grid';
				brandInput.value = st.brand_title || '';
				var wm = st.wallpaper_mode || 'gradient';
				wpSelect.value = wm === 'local' ? 'local' : 'gradient';
				updCheck.checked = st.update_check !== false;
				setMsg('', false);
				openState = true;
				backdrop.style.display = 'flex';
				requestAnimationFrame(function() {
					backdrop.classList.add('is-open');
				});
			},
			close: close,
			isOpen: function() { return openState; }
		};
	}

	function applyUpdateInfo(info) {
		if (!info || !ui || !ui.updatePill)
			return;
		if (core.compareVersion(info.version, VERSION) <= 0) {
			ui.updatePill.style.display = 'none';
			return;
		}
		var dismissed = '';
		try { dismissed = localStorage.getItem('maofan-update-dismissed') || ''; } catch (e) {}
		if (dismissed === info.version) {
			ui.updatePill.style.display = 'none';
			return;
		}
		latestUpdateInfo = info;
		setText(ui.updatePill, 'Yeni Sürüm v' + info.version + ' ↑');
		ui.updatePill.style.display = '';
	}

	function fetchUpdateInfo(url) {
		if (typeof fetch !== 'function' || !/^https:\/\/api\.github\.com\/repos\/Nuilas\/luci-mao(\/|$)/i.test(String(url || '').trim()))
			return Promise.reject(Error('Güncelleme kaynağına erişilemiyor'));
		var cleanUrl = String(url).trim();
		var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
		var tId = ctrl ? setTimeout(function() { ctrl.abort(); }, 4500) : null;
		return fetch(cleanUrl, {
			method: 'GET',
			cache: 'no-store',
			signal: ctrl ? ctrl.signal : undefined
		}).then(function(resp) {
			if (!resp.ok)
				throw Error('HTTP ' + resp.status);
			return resp.json();
		}).then(function(data) {
			var info = normalizeUpdatePayload(data);
			try {
				localStorage.setItem('maofan-update-cache', JSON.stringify({
					url: cleanUrl,
					ts: Date.now(),
					info: info
				}));
			} catch (e) {}
			return info;
		}).finally(function() {
			if (tId)
				clearTimeout(tId);
		});
	}

	function maybeCheckUpdate(cfgObj) {
		if (updateChecked || !cfgObj || cfgObj.enabled === false || !cfgObj.url)
			return;
		updateChecked = true;
		var url = String(cfgObj.url).trim();
		if (!/^https?:\/\//i.test(url))
			return;

		var nowMs = Date.now();
		try {
			var cachedRaw = localStorage.getItem('maofan-update-cache');
			if (cachedRaw) {
				var cached = JSON.parse(cachedRaw);
				if (cached && cached.url === url && (nowMs - (cached.ts || 0)) < 86400000) {
					if (cached.info)
						applyUpdateInfo(cached.info);
					return;
				}
			}
		} catch (e) {}

		if (typeof fetch !== 'function')
			return;

		setTimeout(function() {
			if (stopped)
				return;
			fetchUpdateInfo(url).then(function(info) {
				if (info && !stopped)
					applyUpdateInfo(info);
			}).catch(function() {
				// Quietly ignore offline / 404 / timeout without disturbing the user
			});
		}, 1500);
	}

	async function triggerNat() {
		try {
			await api.nat();
			errorText = '';
			schedule(300);
		} catch (e) {
			errorText = 'Test başlatılamadı: ' + (e.message || e);
			if (latest)
				updateView(latest);
		}
	}

	function ensureSkeleton() {
		if (ui)
			return ui;

		root.replaceChildren();

		// Top bar: Model + optional Update Pill + Reboot
		var modelEl = el('strong', 'mf-model', 'OpenWrt');
		var updatePill = el('button', 'mf-update-pill', '');
		updatePill.type = 'button';
		updatePill.style.display = 'none';
		updatePill.title = 'Yeni sürüm notlarını gör';
		updatePill.onclick = function() {
			if (latestUpdateInfo && updateModal)
				updateModal.open(latestUpdateInfo);
		};
		var topLeft = add(el('div', 'mf-top-left'), [modelEl, updatePill]);
		var rebootBtn = button('Yeniden Başlat', async function() {
			try {
				await api.reboot();
			} catch (e) {
				errorText = 'Yeniden başlatma başarısız: ' + (e.message || e);
				if (latest)
					updateView(latest);
			}
		}, 'mf-btn mf-primary mf-reboot-btn', 'reboot');
		// Inline status strip (centered inside top bar)
		var statusDot = el('span', 'mf-pulse-dot');
		var statusWanText = el('strong', 'mf-status-state', 'Ağ denetleniyor');
		var statusDevText = el('span', '', '0 cihaz');
		var statusUptimeText = el('span', '', 'Çalışma: —');
		var statusEl = add(el('div', 'mf-status'), [
			add(el('span', 'mf-status-item'), [statusDot, statusWanText]),
			el('span', 'mf-status-sep', ''),
			add(el('span', 'mf-status-item'), [icon('devices', 'mf-status-ico'), statusDevText]),
			el('span', 'mf-status-sep', ''),
			add(el('span', 'mf-status-item'), [icon('clock', 'mf-status-ico'), statusUptimeText])
		]);

		var top = add(el('div', 'mf-top'), [topLeft, statusEl, rebootBtn]);

		var errorEl = el('div', 'mf-notice warn', '');
		errorEl.style.display = 'none';

		// Network Connection 3-node Topology Card (WAN <-> Router <-> Clients)
		var topoBadgeDot = el('i', 'mf-topo-badge-dot');
		var topoBadgeText = el('span', '', 'Denetleniyor');
		var topoBadge = add(el('span', 'mf-topo-badge'), [topoBadgeDot, topoBadgeText]);
		var topoHead = add(el('div', 'mf-topo-head'), [
			el('span', 'mf-topo-title', 'Ağ Bağlantısı'),
			topoBadge
		]);

		var topoWanTitle = el('strong', 'mf-topo-node-title', 'İnternet');
		var topoWanSub = el('span', 'mf-topo-node-sub', '—');
		var topoWanNode = add(el('div', 'mf-topo-node'), [
			add(el('div', 'mf-topo-icon'), [icon('globe', 'mf-topo-svg')]),
			topoWanTitle,
			topoWanSub
		]);

		var topoWanLat = el('span', 'mf-topo-link-label', 'Gecikme —');
		var topoLinkLeft = add(el('div', 'mf-topo-link'), [
			topoWanLat,
			add(el('div', 'mf-topo-track'), [
				el('span', 'mf-topo-dot is-a'),
				el('span', 'mf-topo-dot is-b')
			])
		]);

		var topoRouterTitle = el('strong', 'mf-topo-node-title', 'OpenWrt');
		var topoRouterNode = add(el('div', 'mf-topo-node'), [
			add(el('div', 'mf-topo-icon is-hero'), [icon('router', 'mf-topo-svg')]),
			topoRouterTitle,
			el('span', 'mf-topo-node-sub', 'Bu Yönlendirici')
		]);

		var topoLanLabel = el('span', 'mf-topo-link-label', 'LAN · br-lan');
		var topoLinkRight = add(el('div', 'mf-topo-link'), [
			topoLanLabel,
			add(el('div', 'mf-topo-track'), [
				el('span', 'mf-topo-dot is-a'),
				el('span', 'mf-topo-dot is-b')
			])
		]);

		var topoDevTitle = el('strong', 'mf-topo-node-title', '0 Cihaz');
		var topoDevSub = el('span', 'mf-topo-node-sub', 'Çevrimiçi');
		var topoDevNode = add(el('button', 'mf-topo-node is-clickable'), [
			add(el('div', 'mf-topo-icon'), [icon('devices', 'mf-topo-svg')]),
			topoDevTitle,
			topoDevSub
		]);
		topoDevNode.type = 'button';
		topoDevNode.title = 'İstemci listesine git';

		var topoFlow = add(el('div', 'mf-topo-flow'), [
			topoWanNode,
			topoLinkLeft,
			topoRouterNode,
			topoLinkRight,
			topoDevNode
		]);

		function makeTopoMeta(label) {
			var v = el('strong', 'mf-topo-meta-val', '—');
			var col = add(el('div', 'mf-topo-meta-col'), [
				el('span', 'mf-topo-meta-k', label),
				v
			]);
			return { col: col, valEl: v };
		}
		var topoMetaIp = makeTopoMeta('WAN IP');
		var topoMetaLat = makeTopoMeta('Ağ Geçidi Gecikmesi');
		var topoMetaDns = makeTopoMeta('DNS');
		var topoMetaUp = makeTopoMeta('Bağlantı Süresi');

		var topoMeta = add(el('div', 'mf-topo-meta'), [
			topoMetaIp.col,
			topoMetaLat.col,
			topoMetaDns.col,
			topoMetaUp.col
		]);

		var topoCard = add(el('section', 'mf-card mf-topo-card'), [
			topoHead,
			topoFlow,
			topoMeta
		]);

		// 4 KPI metric cards
		function makeRateCard(title, iconName, colorCls, noteText) {
			var c = el('section', 'mf-card mf-kpi');
			var head = add(el('div', 'mf-kpi-head'), [
				icon(iconName, 'mf-kpi-ico ' + colorCls),
				el('span', 'mf-kpi-title', title)
			]);
			var numEl = el('span', 'mf-kpi-num ' + colorCls, '—');
			var unitEl = el('span', 'mf-kpi-unit', '');
			var valWrap = add(el('div', 'mf-kpi-val'), [numEl, unitEl]);
			var noteEl = el('div', 'mf-note', noteText);
			add(c, [head, valWrap, noteEl]);
			return { card: c, numEl: numEl, unitEl: unitEl, noteEl: noteEl };
		}

		var downCard = makeRateCard('İndirme Hızı', 'down', 'mf-down', 'WAN indirme hızı');
		var upCard = makeRateCard('Yükleme Hızı', 'up', 'mf-up', 'WAN yükleme hızı');

		// Connections KPI card (clickable to open live connections monitor)
		var connCard = el('section', 'mf-card mf-kpi mf-kpi-clickable');
		connCard.setAttribute('role', 'button');
		connCard.setAttribute('tabindex', '0');
		connCard.title = 'Canlı bağlantı ayrıntılarını görmek için tıklayın';
		var connHead = add(el('div', 'mf-kpi-head'), [
			icon('link', 'mf-kpi-ico'),
			el('span', 'mf-kpi-title', 'Bağlantılar'),
			el('span', 'mf-kpi-link', 'Ayrıntılar ›')
		]);
		var connNumEl = el('span', 'mf-kpi-num', '—');
		var connMaxEl = el('span', 'mf-kpi-max', '');
		var connValWrap = add(el('div', 'mf-kpi-val'), [connNumEl, connMaxEl]);
		var connFill = el('div', 'mf-bar-fill mf-bar-down');
		var connPctEl = el('span', 'mf-bar-pct', '0%');
		var connBarWrap = add(el('div', 'mf-bar-row'), [
			add(el('div', 'mf-bar-track'), [connFill]),
			connPctEl
		]);
		add(connCard, [connHead, connValWrap, connBarWrap]);
		connCard.onclick = function() {
			if (connModal)
				connModal.open('');
		};
		connCard.onkeydown = function(ev) {
			if (ev.key === 'Enter' || ev.key === ' ') {
				ev.preventDefault();
				if (connModal)
					connModal.open('');
			}
		};

		// NAT KPI card with capsule badge + compact refresh button
		var natCard = el('section', 'mf-card mf-kpi');
		var natBtn = button('Test Et', triggerNat, 'mf-btn mf-btn-xs', 'refresh');
		natBtn.title = 'NAT türünü manuel test et';
		var natTitleEl = el('span', 'mf-kpi-title', 'NAT Türü');
		var natHead = add(el('div', 'mf-kpi-head'), [
			icon('nat', 'mf-kpi-ico'),
			natTitleEl,
			natBtn
		]);
		var natBadge = el('span', 'mf-badge muted', 'Test Edilmedi');
		var natValWrap = add(el('div', 'mf-kpi-val mf-kpi-badge-wrap'), [natBadge]);
		var natNote = el('span', 'mf-note', 'Manuel STUN');
		var natFoot = add(el('div', 'mf-nat-foot'), [natNote]);
		add(natCard, [natHead, natValWrap, natFoot]);

		var metrics = add(el('div', 'mf-metrics'), [
			downCard.card,
			upCard.card,
			connCard,
			natCard
		]);

		// Full-width Hardware Ports Strip Card (Ethernet + USB)
		var portsCard = el('section', 'mf-card mf-ports-bar-card');
		var portsActivePill = el('span', 'mf-pill-muted', '');
		var portsHeadLeft = add(el('div', 'mf-card-title-left'), [
			icon('wired', 'mf-card-ico'),
			el('h3', '', 'Fiziksel Portlar'),
			portsActivePill
		]);
		var portsLegend = add(el('span', 'mf-ports-legend'), [
			add(el('span', 'mf-legend-item'), [el('i', 'mf-dot is-up'), document.createTextNode('Bağlı')]),
			add(el('span', 'mf-legend-item'), [el('i', 'mf-dot is-down'), document.createTextNode('Bağlı Değil')])
		]);
		var portsCardHead = add(el('div', 'mf-card-head mf-ports-card-head'), [portsHeadLeft, portsLegend]);
		var ethStripEl = el('div', 'mf-eth-strip');
		var portsDivider = el('div', 'mf-ports-divider');
		var usbStripEl = el('div', 'mf-usb-strip');
		var hwPortsRow = add(el('div', 'mf-hwports-row'), [ethStripEl, portsDivider, usbStripEl]);
		add(portsCard, [portsCardHead, hwPortsRow]);

		// Traffic chart card (5m / 15m real-time rate + Today 24h / 7-day whole-home totals)
		var trafficCard = el('section', 'mf-card mf-equal-card');
		var trafficSubEl = el('span', 'mf-title-sub', '');
		trafficSubEl.style.display = 'none';
		var trafficHeadLeft = add(el('div', 'mf-card-title-left'), [
			icon('chart', 'mf-card-ico mf-down'),
			el('h3', '', 'Canlı Trafik'),
			trafficSubEl
		]);
		var trafficViewBtns = {};
		function makeTrafficBtn(key, label) {
			var b = el('button', 'mf-seg-btn' + (key === '15m' ? ' is-active' : ''), label);
			b.type = 'button';
			b.onclick = function() {
				trafficView = key;
				renderTrafficChart();
			};
			trafficViewBtns[key] = b;
			return b;
		}
		var trafficTools = add(el('div', 'mf-traffic-tools'), [
			add(el('span', 'mf-legend-pair'), [
				add(el('span', 'mf-legend-chip'), [el('i', 'mf-line-mark down'), document.createTextNode('İndirme')]),
				add(el('span', 'mf-legend-chip'), [el('i', 'mf-line-mark up'), document.createTextNode('Yükleme')])
			]),
			add(el('div', 'mf-seg'), [
				makeTrafficBtn('15m', '15 dk'),
				makeTrafficBtn('today', 'Bugün'),
				makeTrafficBtn('7d', '7 Gün')
			])
		]);
		var chartWrap = el('div', 'mf-chart-wrap');
		var chartCtrl = createTrafficChart(chartWrap);
		add(trafficCard, [add(el('div', 'mf-card-head'), [trafficHeadLeft, trafficTools]), chartWrap]);

		// Internet info card (aligned strictly to match Traffic chart height)
		var internetCard = el('section', 'mf-card mf-equal-card mf-internet-card');
		var wanTabsEl = el('div', 'mf-seg mf-seg-xs mf-wan-tabs');
		wanTabsEl.style.display = 'none';
		var wanProtoDot = el('i', 'mf-proto-dot');
		var wanProtoText = el('span', '', '');
		var wanProtoPill = add(el('span', 'mf-inet-pill'), [wanProtoDot, wanProtoText]);
		var internetHeadExtra = add(el('div', 'mf-inet-head-extra'), [wanTabsEl, wanProtoPill]);

		function makeInfoRow(label) {
			var labelEl = el('span', 'mf-row-label', label);
			var valEl = el('strong', 'mf-row-val', '—');
			var rowEl = add(el('div', 'mf-row'), [labelEl, valEl]);
			return { row: rowEl, labelEl: labelEl, valEl: valEl };
		}
		var wanIpRow = makeInfoRow('WAN IPv4');
		var pubIpRow = makeInfoRow('Genel IPv4');
		var gwRow = makeInfoRow('Varsayılan Ağ Geçidi');
		var gwLatPill = el('span', 'mf-badge-sm muted mf-gw-lat-pill', '—');
		var gwLatRow = add(el('div', 'mf-row'), [
			el('span', 'mf-row-label', 'Ağ Geçidi Gecikmesi'),
			gwLatPill
		]);
		var dnsValEl = el('div', 'mf-dns-list');
		var dnsRow = {
			row: add(el('div', 'mf-row'), [el('span', 'mf-row-label', 'DNS Sunucuları'), dnsValEl]),
			valEl: dnsValEl
		};
		var ipv6ValEl = el('div', 'mf-ipv6-val');
		var ipv6Row = {
			row: add(el('div', 'mf-row mf-row-ipv6'), [el('span', 'mf-row-label', 'IPv6'), ipv6ValEl]),
			valEl: ipv6ValEl
		};
		var internetRows = add(el('div', 'mf-internet-rows'), [
			wanIpRow.row,
			pubIpRow.row,
			gwRow.row,
			gwLatRow,
			dnsRow.row,
			ipv6Row.row
		]);

		add(internetCard, [
			cardHeader('globe', 'İnternet Bilgisi', '', internetHeadExtra),
			internetRows
		]);

		// Clients card (Online / Offline tabs + Month / Today traffic period switch)
		var devicesCard = el('section', 'mf-card mf-devices-card');
		var tabOnlineBtn = el('button', 'mf-seg-btn is-active', 'Çevrimiçi 0');
		tabOnlineBtn.type = 'button';
		tabOnlineBtn.onclick = function() {
			clientTabMode = 'online';
			showAllDevices = false;
			if (latest) updateView(latest);
		};
		var tabOfflineBtn = el('button', 'mf-seg-btn', 'Çevrimdışı 0');
		tabOfflineBtn.type = 'button';
		tabOfflineBtn.onclick = function() {
			clientTabMode = 'offline';
			showAllDevices = false;
			if (latest) updateView(latest);
		};
		var periodBtnToday = el('button', 'mf-seg-btn is-active', 'Bugün');
		periodBtnToday.type = 'button';
		periodBtnToday.onclick = function() {
			trafficPeriodMode = 'today';
			if (latest) updateView(latest);
		};
		var periodBtnMonth = el('button', 'mf-seg-btn', 'Bu Ay');
		periodBtnMonth.type = 'button';
		periodBtnMonth.onclick = function() {
			trafficPeriodMode = 'period';
			if (latest) updateView(latest);
		};
		var devHeadRight = add(el('div', 'mf-dev-head-right'), [
			add(el('div', 'mf-seg mf-seg-xs'), [periodBtnToday, periodBtnMonth])
		]);
		var devHeaderLeft = add(el('div', 'mf-card-title-left'), [
			icon('devices', 'mf-card-ico'),
			el('h3', '', 'İstemciler'),
			add(el('div', 'mf-seg mf-seg-xs mf-client-tabs'), [tabOnlineBtn, tabOfflineBtn])
		]);
		var devHead = add(el('div', 'mf-card-head'), [devHeaderLeft, devHeadRight]);

		var tableWrap = el('div', 'mf-table-wrap');
		var table = el('table', 'mf-table');
		var headRow = el('tr');
		var colAccessTh = el('th', '', 'Erişim');
		var colDownTh = el('th', '', 'İndirme');
		var colUpTh = el('th', '', 'Yükleme');
		var colLastSeenTh = el('th', '', 'Son Görülme');
		colLastSeenTh.style.display = 'none';
		var totalColTh = el('th', 'is-right', 'Bugünkü Trafik');
		add(headRow, [el('th', '', 'Cihaz'), colAccessTh, colDownTh, colUpTh, colLastSeenTh, totalColTh]);
		table.appendChild(add(el('thead'), [headRow]));
		var tableBody = el('tbody');
		table.appendChild(tableBody);
		tableWrap.appendChild(table);

		var emptyClientsEl = el('p', 'mf-note mf-empty', 'Henüz cihaz bulunamadı');
		emptyClientsEl.style.display = 'none';
		var toggleMoreBtn = el('button', 'mf-more-btn', '');
		toggleMoreBtn.type = 'button';
		toggleMoreBtn.style.display = 'none';
		toggleMoreBtn.onclick = function() {
			showAllDevices = !showAllDevices;
			if (latest)
				updateView(latest);
		};
		var nlbwNoticeEl = add(el('div', 'mf-notice warn'), [
			icon('alert', 'mf-notice-svg'),
			el('span', '', 'nlbwmon veya çekirdek conntrack trafik sayacı algılanmadı; cihaz bazlı trafik kullanılamıyor.')
		]);
		nlbwNoticeEl.style.display = 'none';

		var offloadDismissed = false;
		try { offloadDismissed = sessionStorage.getItem('maofan-offload-notice-dismissed') === '1'; } catch (e) {}
		var offloadCloseBtn = el('button', 'mf-notice-close', '×');
		offloadCloseBtn.type = 'button';
		offloadCloseBtn.title = 'Bu oturumda bir daha gösterme';
		offloadCloseBtn.setAttribute('aria-label', 'Uyarıyı kapat');
		var offloadNoticeText = el('span', '', '');
		var offloadNoticeEl = add(el('div', 'mf-notice info mf-notice-dismissible'), [
			icon('info', 'mf-notice-svg'),
			offloadNoticeText,
			offloadCloseBtn
		]);
		offloadNoticeEl.style.display = 'none';
		offloadCloseBtn.onclick = function() {
			offloadDismissed = true;
			offloadNoticeEl.style.display = 'none';
			try { sessionStorage.setItem('maofan-offload-notice-dismissed', '1'); } catch (e) {}
		};

		add(devicesCard, [devHead, tableWrap, emptyClientsEl, toggleMoreBtn, nlbwNoticeEl, offloadNoticeEl]);

		// Router hardware status card (strict 4-column alignment for bar metrics)
		var hwCard = el('section', 'mf-card mf-hw-card');

		var cpuPctEl = el('strong', 'mf-hw-pct', '—');
		var cpuSegs = [];
		var cpuSegBox = el('div', 'mf-cpu-segs');
		for (var ci = 0; ci < 6; ci++) {
			var seg = el('span', 'mf-cpu-seg');
			cpuSegs.push(seg);
			cpuSegBox.appendChild(seg);
		}
		var cpuSpecEl = el('span', 'mf-note mf-hw-right', '');
		var hwCpuRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', 'CPU'),
			cpuPctEl,
			cpuSegBox,
			cpuSpecEl
		]);

		var memPctEl = el('strong', 'mf-hw-pct', '—');
		var memBarFill = el('div', 'mf-bar-fill mf-bar-down');
		var memDetailEl = el('span', 'mf-note mf-hw-right', '');
		var hwMemRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', 'Bellek'),
			memPctEl,
			add(el('div', 'mf-bar-track mf-hw-bar'), [memBarFill]),
			memDetailEl
		]);

		var storagePctEl = el('strong', 'mf-hw-pct', '—');
		var storageFill = el('div', 'mf-bar-fill mf-bar-down');
		var storageValEl = el('span', 'mf-note mf-hw-right', '—');
		var hwStorageRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', 'Depolama'),
			storagePctEl,
			add(el('div', 'mf-bar-track mf-hw-bar'), [storageFill]),
			storageValEl
		]);

		var tempGrid = el('div', 'mf-temp-grid');
		var hwTempBlock = add(el('div', 'mf-hw-row mf-hw-temp-grid'), [
			el('span', 'mf-hw-label', 'Sıcaklık'),
			tempGrid
		]);

		var featuresWrap = el('div', 'mf-features-row');

		add(hwCard, [
			cardHeader('router', 'Yönlendirici Durumu', ''),
			hwCpuRow,
			hwMemRow,
			hwStorageRow,
			hwTempBlock,
			featuresWrap
		]);

		// Wireless Summary Card (auto falls back to Quick Links on wired/x86 routers)
		var urls = api.urls || {};
		var wifiCard = el('section', 'mf-card mf-wifi-card');
		var wifiManageLink = el('a', 'mf-card-link', 'Yönet ›');
		wifiManageLink.href = urls.wireless || '/cgi-bin/luci/admin/network/wireless';
		var wifiCardHead = cardHeader('wifi', 'Kablosuz Ağ', 'mf-down', wifiManageLink);
		var wifiListEl = el('div', 'mf-wifi-list');
		add(wifiCard, [wifiCardHead, wifiListEl]);

		var quickCard = el('section', 'mf-card mf-quick-card');
		var quickGrid = add(el('div', 'mf-quick-grid'), [
			add(el('a', 'mf-quick-item'), [icon('wired', 'mf-ico'), el('span', '', 'Arabirimler')]),
			add(el('a', 'mf-quick-item'), [icon('alert', 'mf-ico'), el('span', '', 'Güvenlik Duvarı')]),
			add(el('a', 'mf-quick-item'), [icon('clock', 'mf-ico'), el('span', '', 'Sistem Günlüğü')]),
			add(el('a', 'mf-quick-item'), [icon('disk', 'mf-ico'), el('span', '', 'Paketler')])
		]);
		quickGrid.children[0].href = urls.network || '/cgi-bin/luci/admin/network/network';
		quickGrid.children[1].href = urls.firewall || '/cgi-bin/luci/admin/network/firewall';
		quickGrid.children[2].href = urls.syslog || '/cgi-bin/luci/admin/status/syslog';
		quickGrid.children[3].href = urls.software || '/cgi-bin/luci/admin/system/package-manager';
		add(quickCard, [cardHeader('devices', 'Hızlı Erişim', ''), quickGrid]);
		quickCard.style.display = 'none';

		var rightBottomCol = add(el('div', 'mf-col-right-bottom'), [
			hwCard,
			wifiCard,
			quickCard
		]);

		var rowMid = add(el('div', 'mf-row-mid'), [
			trafficCard,
			internetCard
		]);
		var rowBottom = add(el('div', 'mf-row-bottom is-aligned'), [
			devicesCard,
			rightBottomCol
		]);

		topoDevNode.onclick = function() {
			if (devicesCard && typeof devicesCard.scrollIntoView === 'function')
				devicesCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
		};

		add(root, [top, errorEl, topoCard, metrics, rowMid, rowBottom, portsCard]);

		var overlayHelpers = {
			icon: icon,
			guessIcon: guessDeviceIcon
		};
		updateModal = createUpdateModal();
		settingsModal = createSettingsModal();
		connModal = overlays.createConnectionsModal(root, api, overlayHelpers);
		deviceDrawer = overlays.createDeviceDrawer(root, api, overlayHelpers, {
			onViewConnections: function(target) {
				if (connModal)
					connModal.open(target);
			},
			onSaved: function() {
				schedule(80);
			},
			onChange: function(mac) {
				selectedMac = mac;
				rowMap.forEach(function(entry, key) {
					entry.tr.classList.toggle('is-selected', key === selectedMac);
				});
			}
		});

		ui = {
			modelEl: modelEl,
			updatePill: updatePill,
			statusEl: statusEl,
			statusDot: statusDot,
			statusWanText: statusWanText,
			statusDevText: statusDevText,
			statusUptimeText: statusUptimeText,
			errorEl: errorEl,
			topoBadge: topoBadge,
			topoBadgeText: topoBadgeText,
			topoWanTitle: topoWanTitle,
			topoWanSub: topoWanSub,
			topoWanLat: topoWanLat,
			topoLinkLeft: topoLinkLeft,
			topoRouterTitle: topoRouterTitle,
			topoLanLabel: topoLanLabel,
			topoLinkRight: topoLinkRight,
			topoDevTitle: topoDevTitle,
			topoDevSub: topoDevSub,
			topoMetaIp: topoMetaIp.valEl,
			topoMetaLat: topoMetaLat.valEl,
			topoMetaDns: topoMetaDns.valEl,
			topoMetaUp: topoMetaUp.valEl,
			downNum: downCard.numEl,
			downUnit: downCard.unitEl,
			downNote: downCard.noteEl,
			upNum: upCard.numEl,
			upUnit: upCard.unitEl,
			upNote: upCard.noteEl,
			connNum: connNumEl,
			connMax: connMaxEl,
			connFill: connFill,
			connPct: connPctEl,
			natBadge: natBadge,
			natNote: natNote,
			natBtn: natBtn,
			natCard: natCard,
			natTitleEl: natTitleEl,
			portsCard: portsCard,
			portsActivePill: portsActivePill,
			hwPortsRow: hwPortsRow,
			ethStripEl: ethStripEl,
			portsDivider: portsDivider,
			usbStripEl: usbStripEl,
			trafficSubEl: trafficSubEl,
			trafficViewBtns: trafficViewBtns,
			chart: chartCtrl,
			wanTabsEl: wanTabsEl,
			wanProtoPill: wanProtoPill,
			wanProtoDot: wanProtoDot,
			wanProtoText: wanProtoText,
			wanIpLabel: wanIpRow.labelEl,
			wanIpEl: wanIpRow.valEl,
			pubIpEl: pubIpRow.valEl,
			gwEl: gwRow.valEl,
			gwLatPill: gwLatPill,
			dnsEl: dnsRow.valEl,
			ipv6El: ipv6Row.valEl,
			tabOnlineBtn: tabOnlineBtn,
			tabOfflineBtn: tabOfflineBtn,
			periodBtnMonth: periodBtnMonth,
			periodBtnToday: periodBtnToday,
			colAccessTh: colAccessTh,
			colDownTh: colDownTh,
			colUpTh: colUpTh,
			colLastSeenTh: colLastSeenTh,
			totalColTh: totalColTh,
			tableBody: tableBody,
			emptyClientsEl: emptyClientsEl,
			toggleMoreBtn: toggleMoreBtn,
			nlbwNoticeEl: nlbwNoticeEl,
			offloadNoticeEl: offloadNoticeEl,
			offloadNoticeText: offloadNoticeText,
			isOffloadDismissed: function() { return offloadDismissed; },
			rowBottom: rowBottom,
			hwCard: hwCard,
			cpuPctEl: cpuPctEl,
			cpuSegs: cpuSegs,
			cpuSpecEl: cpuSpecEl,
			memPctEl: memPctEl,
			memBarFill: memBarFill,
			memDetailEl: memDetailEl,
			storagePctEl: storagePctEl,
			storageValEl: storageValEl,
			storageFill: storageFill,
			tempGrid: tempGrid,
			featuresWrap: featuresWrap,
			wifiCard: wifiCard,
			wifiListEl: wifiListEl,
			quickCard: quickCard
		};
		return ui;
	}

	function renderTrafficChart() {
		if (!ui)
			return;
		Object.keys(ui.trafficViewBtns).forEach(function(k) {
			ui.trafficViewBtns[k].classList.toggle('is-active', trafficView === k);
		});
		var stats = latest && latest.traffic_stats;
		if (trafficView === 'today' || trafficView === '7d') {
			var arr = trafficView === 'today'
				? ((stats && stats.hourly) || [])
				: ((stats && stats.daily) || []);
			var sumAll = 0;
			arr.forEach(function(p) { sumAll += (p[0] || 0) + (p[1] || 0); });
			setText(ui.trafficSubEl, (trafficView === 'today' ? 'Bugün toplam ' : '7 gün toplam ') + core.bytes(sumAll));
			ui.trafficSubEl.style.display = '';
			ui.chart.updateBars(trafficView, stats);
		} else {
			ui.trafficSubEl.style.display = 'none';
			ui.chart.update(samples, 900);
		}
	}

	function createDeviceRow(mac, initialIconKey) {
		var tr = el('tr');

		var devIcoBox = add(el('span', 'mf-dev-ico-box'), [icon(initialIconKey, 'mf-dev-ico')]);
		var nameStrong = el('strong', 'mf-dev-name', '');
		var blockedTag = el('span', 'mf-dev-blocked-tag', 'İnternet Kesik');
		blockedTag.style.display = 'none';
		var ipSmall = el('small', 'mf-note', '');
		var nameTd = el('td');
		nameTd.appendChild(add(el('div', 'mf-dev-cell'), [
			devIcoBox,
			add(el('div', 'mf-dev-meta'), [
				add(el('div', 'mf-dev-name-line'), [nameStrong, blockedTag]),
				ipSmall
			])
		]));

		var accessIcoWrap = el('span', 'mf-access-ico');
		var accessText = el('span', '', '');
		var accessTd = el('td');
		accessTd.appendChild(add(el('div', 'mf-access-cell'), [accessIcoWrap, accessText]));

		var downSpark = el('span', 'mf-spark-wrap');
		var downText = el('span', 'mf-rate-num mf-down', '—');
		var downTd = el('td');
		downTd.appendChild(add(el('div', 'mf-rate-cell'), [downSpark, downText]));

		var upSpark = el('span', 'mf-spark-wrap');
		var upText = el('span', 'mf-rate-num mf-up', '—');
		var upTd = el('td');
		upTd.appendChild(add(el('div', 'mf-rate-cell'), [upSpark, upText]));

		var lastSeenTd = el('td', 'mf-lastseen-cell', '—');
		lastSeenTd.style.display = 'none';

		var totalTd = el('td', 'is-right mf-total-cell', '—');

		add(tr, [nameTd, accessTd, downTd, upTd, lastSeenTd, totalTd]);

		tr.onclick = function() {
			var found = allDeviceList.find(function(item) { return item.client.mac === mac; });
			if (found && deviceDrawer)
				deviceDrawer.open(found);
		};

		return {
			tr: tr,
			iconKey: initialIconKey,
			devIcoBox: devIcoBox,
			nameStrong: nameStrong,
			blockedTag: blockedTag,
			ipSmall: ipSmall,
			accessType: null,
			accessIcoWrap: accessIcoWrap,
			accessText: accessText,
			downTd: downTd,
			downSpark: downSpark,
			downText: downText,
			upTd: upTd,
			upSpark: upSpark,
			upText: upText,
			lastSeenTd: lastSeenTd,
			totalTd: totalTd
		};
	}

	function updateDevicesTable(list, isOfflineTab, nowSec, accountingAvailable) {
		latestDeviceList = list;
		var tbody = ui.tableBody;
		var limit = showAllDevices ? list.length : DEFAULT_VISIBLE_DEVICES;
		var visible = list.slice(0, limit);
		var activeMacs = new Set();
		var desiredNodes = [];

		setText(ui.colAccessTh, isOfflineTab ? 'Son Erişim' : 'Erişim');
		ui.colDownTh.style.display = isOfflineTab ? 'none' : '';
		ui.colUpTh.style.display = isOfflineTab ? 'none' : '';
		ui.colLastSeenTh.style.display = isOfflineTab ? '' : 'none';

		visible.forEach(function(d) {
			var mac = d.client.mac;
			activeMacs.add(mac);
			var newIconKey = d.client.icon || guessDeviceIcon(d.client.name);
			var entry = rowMap.get(mac);
			if (!entry) {
				entry = createDeviceRow(mac, newIconKey);
				rowMap.set(mac, entry);
			}

			if (entry.iconKey !== newIconKey) {
				entry.iconKey = newIconKey;
				entry.devIcoBox.replaceChildren(icon(newIconKey, 'mf-dev-ico'));
			}

			entry.tr.classList.toggle('is-selected', mac === selectedMac);
			entry.tr.classList.toggle('mf-row-offline', isOfflineTab);
			entry.tr.classList.toggle('mf-row-blocked', !!d.client.blocked);
			setText(entry.nameStrong, d.client.name);
			entry.blockedTag.style.display = d.client.blocked ? '' : 'none';
			setText(entry.ipSmall, d.client.ip || d.client.mac);

			var rawAccess = d.client.access || d.client.device || '';
			var isWifi = rawAccess.indexOf('Wi-Fi') !== -1;
			var isHist = rawAccess === 'Geçmiş Kayıt';
			var accessKind = isWifi ? 'wifi' : (isHist ? 'clock' : 'wired');
			if (entry.accessType !== accessKind) {
				entry.accessType = accessKind;
				entry.accessIcoWrap.replaceChildren(icon(accessKind, 'mf-acc-svg'));
			}
			var accessLabel = isWifi ? (rawAccess.replace(/^Wi-Fi\s*·?\s*/i, '') || 'Wi-Fi') : (isHist ? 'Geçmiş Kayıt' : 'Kablolu');
			setText(entry.accessText, accessLabel);
			entry.accessText.parentNode.title = d.client.signal != null
				? (rawAccess + ' · Sinyal ' + d.client.signal + ' dBm')
				: rawAccess;

			entry.downTd.style.display = isOfflineTab ? 'none' : '';
			entry.upTd.style.display = isOfflineTab ? 'none' : '';
			entry.lastSeenTd.style.display = isOfflineTab ? '' : 'none';

			if (isOfflineTab) {
				setText(entry.lastSeenTd, formatLastSeen(d.client.last_seen, nowSec));
			} else {
				var hist = d.history || [];
				var rxHist = hist.map(function(pt) { return pt[0]; });
				var txHist = hist.map(function(pt) { return pt[1]; });
				entry.downSpark.replaceChildren(createSparkline(rxHist, 'var(--mf-down)'));
				entry.upSpark.replaceChildren(createSparkline(txHist, 'var(--mf-up)'));
				setText(entry.downText, core.rate(d.rx));
				setText(entry.upText, core.rate(d.tx));
			}

			var showT = trafficPeriodMode === 'today' ? d.todayT : d.t;
			var hasTraffic = showT && (accountingAvailable || (showT.rx + showT.tx) > 0);
			setText(entry.totalTd, hasTraffic ? core.bytes(showT.rx + showT.tx) : '—');

			desiredNodes.push(entry.tr);
		});

		Array.from(rowMap.keys()).forEach(function(mac) {
			if (!activeMacs.has(mac)) {
				var old = rowMap.get(mac);
				if (old.tr.parentNode)
					old.tr.remove();
				rowMap.delete(mac);
			}
		});

		var cursor = tbody.firstChild;
		desiredNodes.forEach(function(node) {
			if (cursor === node) {
				cursor = cursor.nextSibling;
			} else {
				tbody.insertBefore(node, cursor);
			}
		});
		while (cursor) {
			var next = cursor.nextSibling;
			tbody.removeChild(cursor);
			cursor = next;
		}

		if (list.length > DEFAULT_VISIBLE_DEVICES) {
			ui.toggleMoreBtn.style.display = '';
			setText(
				ui.toggleMoreBtn,
				showAllDevices ? 'Listeyi Daralt' : ('Tüm ' + (isOfflineTab ? 'Çevrimdışı' : 'Çevrimiçi') + ' İstemcileri Göster (' + list.length + ')')
			);
		} else {
			ui.toggleMoreBtn.style.display = 'none';
		}

		if (ui.rowBottom)
			ui.rowBottom.classList.toggle('is-aligned', !showAllDevices);

		if (deviceDrawer)
			deviceDrawer.sync(allDeviceList);
	}

	function makePortNode(p, isWide) {
		var up = !!p.up;
		var isUsb = p.media === 'usb';
		var slow = !isUsb && up && p.speed > 0 && p.speed <= 100;
		var item = el('div', 'mf-port-item ' + (up ? 'is-up' : 'is-down') + (slow ? ' is-slow' : '') + (isWide ? ' is-wide' : ''));
		var iconBox = el('div', 'mf-port-icon');
		iconBox.appendChild(createPortSvg(p.media));
		if (p.role === 'wan')
			iconBox.appendChild(el('span', 'mf-port-wan-badge', 'W'));
		var label = p.label || p.name;
		var duplexText = p.duplex === 'full' ? 'Tam Çift Yönlü' : (p.duplex === 'half' ? 'Yarı Çift Yönlü' : '');
		var speedText = isUsb
			? (up ? (p.usb_gen || 'Bağlı') : 'Bağlı Değil')
			: (isWide && up && p.speed > 0
				? (formatPortSpeed(p.speed, up) + (duplexText ? (' · ' + duplexText) : ''))
				: formatPortSpeed(p.speed, up));
		if (isUsb) {
			item.title = label + ' · ' + (up ? ('Bağlı · ' + (p.product || 'USB Aygıtı')) : 'Takılı aygıt yok');
		} else {
			item.title = label + ' (' + p.name + ') · ' + (up ? 'Bağlı' : 'Bağlı Değil') +
				(p.speed > 0 ? (' · ' + p.speed + ' Mbps') : '') +
				(duplexText ? (' · ' + duplexText) : '');
		}
		if (isWide) {
			add(item, [
				iconBox,
				add(el('div', 'mf-port-meta'), [
					el('span', 'mf-port-name', label),
					el('span', 'mf-port-speed', speedText)
				])
			]);
		} else {
			add(item, [
				iconBox,
				el('span', 'mf-port-name', label),
				el('span', 'mf-port-speed', speedText)
			]);
		}
		return item;
	}

	function updatePorts(ports, usbPorts) {
		var ethList = ports || [];
		var usbList = usbPorts || [];
		var total = ethList.length + usbList.length;
		if (!total) {
			ui.portsCard.style.display = 'none';
			return;
		}
		ui.portsCard.style.display = '';
		var upCnt = ethList.filter(function(p) { return p.up; }).length +
			usbList.filter(function(p) { return p.up; }).length;
		setText(ui.portsActivePill, 'Bağlı ' + upCnt + ' / ' + total);

		var isWide = total <= 6;
		ui.hwPortsRow.classList.toggle('is-wide', isWide);

		if (isWide) {
			ui.portsDivider.style.display = 'none';
			ui.usbStripEl.style.display = 'none';
			var allNodes = ethList.concat(usbList).map(function(p) { return makePortNode(p, true); });
			ui.ethStripEl.replaceChildren.apply(ui.ethStripEl, allNodes);
		} else {
			ui.ethStripEl.replaceChildren.apply(ui.ethStripEl, ethList.map(function(p) { return makePortNode(p, false); }));
			if (usbList.length) {
				ui.portsDivider.style.display = '';
				ui.usbStripEl.style.display = '';
				ui.usbStripEl.replaceChildren.apply(ui.usbStripEl, usbList.map(function(p) { return makePortNode(p, false); }));
			} else {
				ui.portsDivider.style.display = 'none';
				ui.usbStripEl.style.display = 'none';
			}
		}
	}

	function updateRadios(radios) {
		var list = radios || [];
		if (!list.length) {
			ui.wifiCard.style.display = 'none';
			ui.quickCard.style.display = '';
			return;
		}
		ui.wifiCard.style.display = '';
		ui.quickCard.style.display = 'none';
		var rows = list.map(function(r) {
			var is5g = r.band === '5 GHz';
			var badge = el('span', 'mf-badge-sm ' + (is5g ? 'info' : 'ok'), is5g ? '5G' : '2.4G');
			var subParts = [];
			if (r.channel != null) subParts.push('Kanal ' + r.channel);
			if (r.htmode) subParts.push(formatHtmode(r.htmode));
			var ssidLine = add(el('div', 'mf-wifi-ssid-row'), [
				el('strong', 'mf-wifi-ssid', r.ssid),
				r.encryption ? el('span', 'mf-wifi-enc' + (r.encryption === 'Şifresiz' ? ' is-open' : ''), r.encryption) : null
			]);
			var mid = add(el('div', 'mf-wifi-mid'), [
				ssidLine,
				el('span', 'mf-note', subParts.join(' · ') || r.band)
			]);
			var cnt = el('span', 'mf-wifi-cnt', (r.clients || 0) + ' cihaz');
			return add(el('div', 'mf-wifi-row'), [badge, mid, cnt]);
		});
		ui.wifiListEl.replaceChildren.apply(ui.wifiListEl, rows);
	}

	function ingestSamples(s) {
		var wanKey = (Array.isArray(s.wans) && s.wans.length > 1)
			? s.wans.map(function(w) { return w.name; }).join(',')
			: (s.wan && s.wan.device);
		if (lastWanDevice != null && wanKey != null && wanKey !== lastWanDevice)
			samples = [];
		if (wanKey != null)
			lastWanDevice = wanKey;

		if (s.history && Array.isArray(s.history.wan)) {
			samples = core.mergeHistory(samples, s.history.wan, s.time, 900);
			needHistory = false;
		}

		var prev = s._previous || null;
		var dt = prev ? s.uptime - prev.uptime : 0;
		var rx = core.delta(s.counters && s.counters.rx, prev && prev.counters && prev.counters.rx, dt);
		var tx = core.delta(s.counters && s.counters.tx, prev && prev.counters && prev.counters.tx, dt);

		var pointTime = s.time;
		if (rx == null && s.latest_rate && s.latest_rate.rx != null) {
			rx = s.latest_rate.rx;
			tx = s.latest_rate.tx;
			if (s.latest_rate.time)
				pointTime = s.latest_rate.time;
		}

		if (rx != null || !samples.length)
			samples = core.mergeHistory(samples, [{ time: pointTime, rx: rx, tx: tx }], s.time, 900);

		return { rx: rx, tx: tx };
	}

	function resolveDeviceRates(s) {
		var totals = (s.accounting && s.accounting.totals) || {};
		var cachedRates = s.accounting && s.accounting.rates;

		if (cachedRates && typeof cachedRates === 'object' && Object.keys(cachedRates).length > 0)
			return cachedRates;

		if (!deviceBase || s.uptime < deviceBase.uptime) {
			deviceBase = s;
			fallbackDeviceRates = {};
		} else if (s.uptime - deviceBase.uptime >= 30) {
			var sec = s.uptime - deviceBase.uptime;
			var prevTotals = (deviceBase.accounting && deviceBase.accounting.totals) || {};
			(s.clients || []).forEach(function(client) {
				var t = totals[client.mac];
				var p = prevTotals[client.mac];
				fallbackDeviceRates[client.mac] = {
					rx: core.delta(t && t.rx, p && p.rx, sec, 120),
					tx: core.delta(t && t.tx, p && p.tx, sec, 120),
					h: []
				};
			});
			deviceBase = s;
		}
		return fallbackDeviceRates;
	}

	function updateView(s) {
		ensureSkeleton();
		var rates = (s === latest)
			? (samples.length ? samples[samples.length - 1] : { rx: null, tx: null })
			: ingestSamples(s);

		latest = s;

		var modelName = (s.board && s.board.model) || 'OpenWrt';
		setText(ui.modelEl, modelName);
		if (s.update)
			maybeCheckUpdate(s.update);

		var wanSummary = core.summarizeWans(s.wans, s.wan);
		var isMultiWan = wanSummary.total > 1;
		var activeWan = core.pickActiveWan(wanSummary.list, selectedWanName, s.wan) || s.wan;
		selectedWanName = activeWan ? activeWan.name : null;
		var activeNat = isMultiWan
			? (activeWan && activeWan.nat)
			: ((activeWan && activeWan.nat !== undefined) ? activeWan.nat : s.nat);
		var uplink = core.uplink(activeWan || s.wan);

		ui.statusEl.classList.toggle('is-down', wanSummary.state === 'down');
		ui.statusEl.classList.toggle('is-warn', wanSummary.state === 'partial');
		ui.statusDot.classList.toggle('is-down', wanSummary.state === 'down');
		ui.statusDot.classList.toggle('is-warn', wanSummary.state === 'partial');
		var statusWanText;
		if (isMultiWan) {
			if (wanSummary.state === 'ok')
				statusWanText = wanSummary.total === 2 ? 'Çift WAN Normal' : ('Çoklu WAN Normal (' + wanSummary.online + '/' + wanSummary.total + ')');
			else if (wanSummary.state === 'partial')
				statusWanText = 'Kısmi WAN Çevrimiçi (' + wanSummary.online + '/' + wanSummary.total + ' · ' + wanSummary.offlineNames.join(', ') + ' çevrimdışı)';
			else
				statusWanText = 'WAN Bağlı Değil';
		} else {
			statusWanText = uplink.status;
		}
		setText(ui.statusWanText, statusWanText);
		setText(ui.wanIpLabel, isMultiWan ? 'WAN IPv4' : uplink.ipLabel);
		setText(ui.natTitleEl, isMultiWan ? 'NAT Türü' : uplink.natTitle);
		setText(ui.statusDevText, (s.clients || []).length + ' çevrimiçi istemci');
		setText(ui.statusUptimeText, 'Çalışma: ' + formatUptime(s.uptime));

		// Network Topology Card
		var topoWanUp = !!(activeWan && activeWan.up);
		var topoState = wanSummary.state || (topoWanUp ? 'ok' : 'down');
		ui.topoBadge.className = 'mf-topo-badge is-' + topoState;
		setText(ui.topoBadgeText, topoState === 'ok' ? 'Bağlı' : (topoState === 'partial' ? 'Kısmi' : 'Bağlı Değil'));
		setText(ui.topoWanTitle, isMultiWan ? ('Çoklu WAN (' + wanSummary.online + '/' + wanSummary.total + ')') : (uplink.role === 'lan' ? 'Üst Ağ' : 'İnternet'));
		setText(ui.topoWanSub, !topoWanUp ? 'Bağlı Değil' : (uplink.proto || formatWanProto(activeWan && activeWan.proto)));
		var topoLat = activeWan && activeWan.gateway_latency_ms;
		var topoLatStr = (topoLat != null && Number.isFinite(topoLat))
			? (topoLat < 1 ? '<1 ms' : (Math.round(topoLat) + ' ms'))
			: (topoWanUp ? 'Ölçülüyor' : '—');
		setText(ui.topoWanLat, topoWanUp ? ('Gecikme ' + topoLatStr) : 'Bağlantı yok');
		ui.topoLinkLeft.classList.toggle('is-active', topoWanUp);
		ui.topoLinkLeft.classList.toggle('is-down', !topoWanUp);
		setText(ui.topoRouterTitle, (s.board && s.board.hostname) || 'OpenWrt');
		var activeRadios = (s.radios || []).filter(function(r) { return r && r.up !== false && r.band; });
		var radioBands = [];
		activeRadios.forEach(function(r) {
			if (radioBands.indexOf(r.band) === -1)
				radioBands.push(r.band);
		});
		setText(ui.topoLanLabel, radioBands.length ? ('Wi-Fi ' + radioBands.join(' / ')) : 'LAN · br-lan');
		var onlineCount = (s.clients || []).length;
		ui.topoLinkRight.classList.toggle('is-active', onlineCount > 0);
		setText(ui.topoDevTitle, onlineCount + ' Cihaz');
		setText(ui.topoDevSub, onlineCount > 0 ? 'Çevrimiçi' : 'Cihaz yok');
		setText(ui.topoMetaIp, (activeWan && activeWan.ip) || '—');
		setText(ui.topoMetaLat, topoLatStr);
		var topoDnsList = (activeWan && activeWan.dns) || [];
		setText(ui.topoMetaDns, topoDnsList.length ? topoDnsList[0] : 'Yerel DNS');
		var topoUpSec = (activeWan && activeWan.uptime != null) ? activeWan.uptime : s.uptime;
		setText(ui.topoMetaUp, topoWanUp ? formatUptime(topoUpSec) : '—');

		if (errorText) {
			setText(ui.errorEl, errorText);
			ui.errorEl.style.display = '';
		} else {
			ui.errorEl.style.display = 'none';
		}

		// KPI: Download & Upload with separated numeric/unit typography
		var downP = core.rateParts(rates.rx);
		setText(ui.downNum, downP.num);
		setText(ui.downUnit, downP.unit);

		var upP = core.rateParts(rates.tx);
		setText(ui.upNum, upP.num);
		setText(ui.upUnit, upP.unit);

		if (!isMultiWan) {
			ui.downNote.className = 'mf-note';
			ui.upNote.className = 'mf-note';
			setText(ui.downNote, uplink.rxNote);
			setText(ui.upNote, uplink.txNote);
			ui.downNote.removeAttribute('title');
			ui.upNote.removeAttribute('title');
		} else {
			var downParts = [];
			var upParts = [];
			var hasPerWanRate = false;
			wanSummary.list.forEach(function(w) {
				var lbl = w.label || w.name;
				if (!w.up) {
					downParts.push(lbl + ' çevrimdışı');
					upParts.push(lbl + ' çevrimdışı');
				} else if (w.rate && w.rate.rx != null) {
					hasPerWanRate = true;
					downParts.push(lbl + ' ' + core.rate(w.rate.rx));
					upParts.push(lbl + ' ' + core.rate(w.rate.tx));
				}
			});
			ui.downNote.className = 'mf-note mf-kpi-note-multi';
			ui.upNote.className = 'mf-note mf-kpi-note-multi';
			var downNoteText = hasPerWanRate ? downParts.join(' · ') : 'Çoklu WAN toplam indirme';
			var upNoteText = hasPerWanRate ? upParts.join(' · ') : 'Çoklu WAN toplam yükleme';
			setText(ui.downNote, downNoteText);
			setText(ui.upNote, upNoteText);
			ui.downNote.title = downNoteText;
			ui.upNote.title = upNoteText;
		}

		// KPI: Connections with progress bar
		var cCount = s.connections && s.connections.count;
		var cMax = s.connections && s.connections.max;
		setText(ui.connNum, cCount == null ? '—' : cCount.toLocaleString());
		setText(ui.connMax, cMax ? (' / ' + cMax.toLocaleString()) : '');
		var cPct = (cCount != null && cMax > 0) ? Math.min(100, (cCount / cMax) * 100) : 0;
		ui.connFill.style.width = Math.max(cPct > 0 ? 2 : 0, cPct).toFixed(1) + '%';
		ui.connFill.className = 'mf-bar-fill ' + (cPct >= 85 ? 'mf-bar-danger' : (cPct >= 65 ? 'mf-bar-warn' : 'mf-bar-down'));
		setText(ui.connPct, cPct < 1 && cPct > 0 ? cPct.toFixed(1) + '%' : Math.round(cPct) + '%');

		// KPI: NAT badge
		var natMap = {
			open: { text: 'Doğrudan Genel IP', cls: 'ok' },
			'full-cone': { text: 'NAT1 · Full Cone', cls: 'ok' },
			restricted: { text: 'NAT2 · Restricted', cls: 'info' },
			'port-restricted': { text: 'NAT3 · Port-Restricted', cls: 'warn' },
			symmetric: { text: 'NAT4 · Simetrik', cls: 'danger' },
			unknown: { text: 'Belirlenemedi', cls: 'muted' }
		};
		var natInfo;
		if (s.nat_running)
			natInfo = { text: 'Test ediliyor…', cls: 'info' };
		else if (activeNat && s.time - activeNat.time > 86400)
			natInfo = { text: 'Test güncel değil', cls: 'muted' };
		else if (activeNat && activeNat.type === 'unknown' && activeNat.error && activeNat.error.indexOf('maofan-stun') >= 0)
			natInfo = { text: 'Çevrimiçi test gerekli', cls: 'muted' };
		else
			natInfo = natMap[(activeNat || {}).type] || { text: 'Test Edilmedi', cls: 'muted' };

		var longNatBadge = natInfo.text.length >= 16;
		ui.natBadge.className = 'mf-badge ' + natInfo.cls + (longNatBadge ? ' is-compact' : '');
		setText(ui.natBadge, natInfo.text);
		var natNote = isMultiWan ? ((activeWan.label || activeWan.name) + ' · Manuel STUN') : 'Manuel STUN';
		if (activeNat && activeNat.time) {
			var ageMin = Math.max(0, Math.floor((s.time - activeNat.time) / 60));
			var ageText = ageMin < 1 ? 'Az önce' : (ageMin < 60 ? (ageMin + ' dk önce') : (Math.floor(ageMin / 60) + ' sa önce'));
			natNote = (isMultiWan ? (activeWan.label || activeWan.name) : uplink.natNote) + ' · ' + ageText;
		}
		setText(ui.natNote, natNote);
		ui.natBtn.disabled = !!s.nat_running;
		ui.natBtn.classList.toggle('is-spinning', !!s.nat_running);
		ui.natCard.removeAttribute('title');

		renderTrafficChart();

		// Hardware ports full-width bar
		updatePorts(s.ports, s.usb_ports);

		// Internet info (PPPoE = green, DHCP/Static = yellow, offline = red)
		if (isMultiWan) {
			var tabsSig = wanSummary.list.map(function(w) {
				return w.name + ':' + (w.up ? 1 : 0) + ':' + (w.name === selectedWanName ? 1 : 0);
			}).join('|');
			if (ui.wanTabsEl.dataset.sig !== tabsSig) {
				ui.wanTabsEl.dataset.sig = tabsSig;
				ui.wanTabsEl.replaceChildren.apply(ui.wanTabsEl, wanSummary.list.map(function(w) {
					var active = w.name === selectedWanName;
					var btn = el('button', 'mf-seg-btn mf-wan-tab-btn' + (active ? ' is-active' : ''));
					btn.type = 'button';
					btn.title = w.name + (w.up ? ' (Çevrimiçi)' : ' (Çevrimdışı)');
					add(btn, [
						el('i', 'mf-wan-tab-dot ' + (w.up ? 'is-up' : 'is-down')),
						el('span', '', w.label || w.name)
					]);
					btn.onclick = function() {
						selectedWanName = w.name;
						if (latest)
							updateView(latest);
					};
					return btn;
				}));
			}
			ui.wanTabsEl.style.display = '';
		} else {
			ui.wanTabsEl.style.display = 'none';
		}

		var wanUp = !!(activeWan && activeWan.up);
		var isPppoe = String((activeWan && activeWan.proto) || '').toLowerCase() === 'pppoe';
		ui.wanProtoPill.classList.toggle('is-down', !wanUp);
		ui.wanProtoPill.classList.toggle('is-warn', wanUp && !isPppoe && !uplink.bypass);
		ui.wanProtoDot.classList.toggle('is-up', wanUp);
		setText(ui.wanProtoText, !wanUp ? 'Bağlı Değil' : (uplink.proto || formatWanProto(activeWan && activeWan.proto)));
		ui.wanProtoPill.title = uplink.role === 'lan'
			? ('Yan yönlendirici: LAN üzerinden üst ağa bağlı · ' + formatWanProto(activeWan && activeWan.proto))
			: ('Bağlantı türü: ' + formatWanProto(activeWan && activeWan.proto));
		setText(ui.wanIpEl, activeWan && activeWan.ip);
		setText(ui.pubIpEl, activeNat && activeNat.public_ip);
		setText(ui.gwEl, activeWan && activeWan.gateway);
		var lat = activeWan && activeWan.gateway_latency_ms;
		if (lat != null && Number.isFinite(lat)) {
			var latText = lat < 1 ? '<1 ms' : (Math.round(lat) + ' ms');
			var latCls = lat <= 15 ? 'ok' : (lat <= 50 ? 'warn' : 'danger');
			ui.gwLatPill.className = 'mf-badge-sm mf-gw-lat-pill ' + latCls;
			setText(ui.gwLatPill, latText);
			ui.gwLatPill.title = 'Yönlendiriciden ağ geçidine (' + activeWan.gateway + ') ICMP gecikmesi';
		} else {
			ui.gwLatPill.className = 'mf-badge-sm muted mf-gw-lat-pill';
			setText(ui.gwLatPill, wanUp ? 'Ölçülüyor' : '—');
			ui.gwLatPill.title = 'İlk ağ geçidi gecikme ölçümü bekleniyor';
		}
		var dnsList = ((activeWan && activeWan.dns) || []).slice(0, 2);
		var dnsKey = dnsList.join(',');
		if (ui.dnsEl.dataset.dnsKey !== dnsKey) {
			ui.dnsEl.dataset.dnsKey = dnsKey;
			if (dnsList.length) {
				ui.dnsEl.replaceChildren.apply(ui.dnsEl, dnsList.map(function(ip) {
					return el('span', 'mf-dns-chip', ip);
				}));
			} else {
				ui.dnsEl.replaceChildren(el('span', 'mf-row-val is-muted', '—'));
			}
		}
		var v6Addr = (activeWan && activeWan.ipv6_addr) || null;
		var v6Prefix = (activeWan && activeWan.ipv6_prefix) || null;
		var v6Primary = v6Addr || v6Prefix || (activeWan && activeWan.ipv6) || null;
		var v6Key = (v6Primary || '') + '|' + (v6Prefix || '');
		if (ui.ipv6El.dataset.v6Key !== v6Key) {
			ui.ipv6El.dataset.v6Key = v6Key;
			if (v6Primary) {
				var addrBtn = el('button', 'mf-ipv6-addr', v6Primary);
				addrBtn.type = 'button';
				addrBtn.title = 'IPv6 adresini kopyala';
				addrBtn.onclick = function() {
					copyText(v6Primary).then(function(ok) {
						if (!ok) return;
						var orig = v6Primary;
						addrBtn.classList.add('is-copied');
						setText(addrBtn, 'Kopyalandı ✓');
						setTimeout(function() {
							addrBtn.classList.remove('is-copied');
							setText(addrBtn, orig);
						}, 1400);
					});
				};
				var nodes = [addrBtn];
				if (v6Prefix && v6Prefix !== v6Primary) {
					var prefBtn = el('button', 'mf-ipv6-prefix', 'PD ' + v6Prefix);
					prefBtn.type = 'button';
					prefBtn.title = 'IPv6 PD önekini kopyala';
					prefBtn.onclick = function() {
						copyText(v6Prefix).then(function(ok) {
							if (!ok) return;
							var origP = 'PD ' + v6Prefix;
							prefBtn.classList.add('is-copied');
							setText(prefBtn, 'Önek kopyalandı ✓');
							setTimeout(function() {
								prefBtn.classList.remove('is-copied');
								setText(prefBtn, origP);
							}, 1400);
						});
					};
					nodes.push(prefBtn);
				}
				ui.ipv6El.replaceChildren.apply(ui.ipv6El, nodes);
			} else {
				ui.ipv6El.replaceChildren(el('span', 'mf-row-val is-muted', 'Adres alınmadı'));
			}
		}

		var status = core.ipStatus(activeWan, activeNat, s.time);
		ui.pubIpEl.title = status.text;

		// Clients (Online & Offline)
		var acc = s.accounting || {};
		var periodLabel = acc.period || 'Bu Ay';
		setText(ui.periodBtnMonth, periodLabel);
		ui.periodBtnMonth.classList.toggle('is-active', trafficPeriodMode === 'period');
		ui.periodBtnToday.classList.toggle('is-active', trafficPeriodMode === 'today');
		setText(ui.totalColTh, (trafficPeriodMode === 'today' ? 'Bugün' : periodLabel) + ' Trafiği');

		var totals = acc.totals || {};
		var todayTotals = acc.today || {};
		var dailyDates = (acc.daily && acc.daily.dates) || [];
		var dailyByMac = (acc.daily && acc.daily.by_mac) || {};
		var deviceRates = resolveDeviceRates(s);

		function wrapClientItem(client, isOff) {
			var t = totals[client.mac];
			var todayT = todayTotals[client.mac] || { rx: 0, tx: 0 };
			var r = isOff ? {} : (deviceRates[client.mac] || {});
			return {
				client: client,
				t: t,
				todayT: todayT,
				nowSec: s.time,
				periodLabel: periodLabel,
				dailyDates: dailyDates,
				dailySeries: dailyByMac[client.mac] || [],
				rx: r.rx,
				tx: r.tx,
				history: r.h || []
			};
		}

		var onlineList = (s.clients || []).map(function(c) { return wrapClientItem(c, false); }).sort(function(a, b) {
			var diff = ((b.rx || 0) + (b.tx || 0)) - ((a.rx || 0) + (a.tx || 0));
			if (diff !== 0)
				return diff;
			var ta = trafficPeriodMode === 'today'
				? (a.todayT.rx + a.todayT.tx)
				: (a.t ? (a.t.rx + a.t.tx) : 0);
			var tb = trafficPeriodMode === 'today'
				? (b.todayT.rx + b.todayT.tx)
				: (b.t ? (b.t.rx + b.t.tx) : 0);
			return tb - ta;
		});

		var offlineList = (s.offline_clients || []).map(function(c) { return wrapClientItem(c, true); });
		allDeviceList = onlineList.concat(offlineList);

		setText(ui.tabOnlineBtn, 'Çevrimiçi ' + onlineList.length);
		setText(ui.tabOfflineBtn, 'Çevrimdışı ' + offlineList.length);
		ui.tabOnlineBtn.classList.toggle('is-active', clientTabMode === 'online');
		ui.tabOfflineBtn.classList.toggle('is-active', clientTabMode === 'offline');

		var isOfflineTab = clientTabMode === 'offline';
		var activeList = isOfflineTab ? offlineList : onlineList;
		var acctAvail = !!(s.accounting && s.accounting.available);
		updateDevicesTable(activeList, isOfflineTab, s.time, acctAvail);
		setText(ui.emptyClientsEl, isOfflineTab ? 'Çevrimdışı istemci kaydı yok' : 'Çevrimiçi istemci yok');
		ui.emptyClientsEl.style.display = activeList.length ? 'none' : '';
		ui.nlbwNoticeEl.style.display = (s.accounting && s.accounting.available) ? 'none' : '';
		var offFeat = (s.features && s.features.offload) || {};
		var hasBypassAccel = offFeat.mode === 'hw' || offFeat.mode === 'sfe' || !!offFeat.hw_flows;
		if (hasBypassAccel && !ui.isOffloadDismissed()) {
			var accelName = offFeat.mode === 'sfe' ? 'SFE Hızlı İletim' : 'Donanım Akış Aktarımı';
			setText(ui.offloadNoticeText, accelName + ' etkin; hızlandırılan trafik çekirdek sayaçlarını atlayabileceği için anlık veya cihaz bazlı değerler farklı görünebilir.');
			ui.offloadNoticeEl.style.display = '';
		} else {
			ui.offloadNoticeEl.style.display = 'none';
		}

		// Router hardware status
		var prev = s._previous || null;
		var cpuVal = core.cpu(s.cpu, prev && prev.cpu);
		if (cpuVal == null && s.cpu_percent != null)
			cpuVal = s.cpu_percent;
		setText(ui.cpuPctEl, cpuVal == null ? '—' : cpuVal.toFixed(0) + '%');
		var activeSegs = cpuVal == null ? 0 : Math.max(cpuVal > 0 ? 1 : 0, Math.round((cpuVal / 100) * ui.cpuSegs.length));
		var cpuTone = cpuVal >= 80 ? 'danger' : (cpuVal >= 60 ? 'warn' : 'down');
		ui.cpuSegs.forEach(function(seg, idx) {
			seg.className = 'mf-cpu-seg' + (idx < activeSegs ? (' is-on tone-' + cpuTone) : '');
		});
		var cpuSpecParts = [];
		if (s.cpu_cores) cpuSpecParts.push(s.cpu_cores + ' Çekirdek');
		if (s.cpu_freq_mhz) {
			cpuSpecParts.push(s.cpu_freq_mhz >= 1000
				? (s.cpu_freq_mhz / 1000).toFixed(1) + ' GHz'
				: s.cpu_freq_mhz + ' MHz');
		}
		setText(ui.cpuSpecEl, cpuSpecParts.join(' · ') || '—');

		function formatUsedTotal(used, total) {
			if (used == null || total == null)
				return '—';
			var uStr = core.bytes(used);
			var tStr = core.bytes(total);
			var um = /^([0-9.]+)\s*(\S+)$/.exec(uStr);
			var tm = /^([0-9.]+)\s*(\S+)$/.exec(tStr);
			if (um && tm && um[2] === tm[2])
				return um[1] + ' / ' + tm[1] + ' ' + tm[2];
			return uStr + ' / ' + tStr;
		}

		var memory = s.memory || {};
		var memAvail = memory.available == null ? memory.free : memory.available;
		var memUsedBytes = memory.total && memAvail != null ? Math.max(0, memory.total - memAvail) : null;
		var memPct = (memory.total && memUsedBytes != null) ? (memUsedBytes / memory.total) * 100 : null;
		setText(ui.memPctEl, memPct == null ? '—' : memPct.toFixed(0) + '%');
		ui.memBarFill.style.width = memPct == null ? '0%' : Math.min(100, memPct).toFixed(1) + '%';
		ui.memBarFill.className = 'mf-bar-fill ' + (memPct >= 85 ? 'mf-bar-danger' : (memPct >= 70 ? 'mf-bar-warn' : 'mf-bar-down'));
		setText(ui.memDetailEl, formatUsedTotal(memUsedBytes, memory.total));
		if (memUsedBytes != null && memory.total)
			ui.memDetailEl.title = 'Kullanılan ' + core.bytes(memUsedBytes) + ' · Kullanılabilir ' + core.bytes(memAvail) + ' · Toplam ' + core.bytes(memory.total);

		var storage = s.storage;
		var availBytes = storage ? storage.bavail * storage.frsize : null;
		var totalBytes = (storage && storage.btotal) ? storage.btotal * storage.frsize : null;
		var usedStorageBytes = (totalBytes != null && availBytes != null) ? Math.max(0, totalBytes - availBytes) : null;
		var storageLow = availBytes != null && availBytes < 2 * 1048576;
		var usedStoragePct = (totalBytes && usedStorageBytes != null)
			? Math.min(100, Math.max(2, (usedStorageBytes / totalBytes) * 100))
			: null;
		setText(ui.storagePctEl, usedStoragePct != null ? usedStoragePct.toFixed(0) + '%' : '—');
		ui.storageFill.style.width = usedStoragePct != null ? usedStoragePct.toFixed(1) + '%' : '0%';
		ui.storageFill.className = 'mf-bar-fill ' + (storageLow ? 'mf-bar-danger' : (usedStoragePct >= 80 ? 'mf-bar-warn' : 'mf-bar-down'));
		var storageText = (usedStorageBytes != null && totalBytes)
			? (formatUsedTotal(usedStorageBytes, totalBytes) + (storageLow ? ' (Alan Düşük)' : ''))
			: (availBytes != null ? ('Boş ' + core.bytes(availBytes)) : '—');
		setText(ui.storageValEl, storageText);
		ui.storageValEl.className = 'mf-note mf-hw-right' + (storageLow ? ' is-warn' : '');
		if (usedStorageBytes != null && totalBytes)
			ui.storageValEl.title = 'Kullanılan ' + core.bytes(usedStorageBytes) + ' · Boş ' + core.bytes(availBytes) + ' · Toplam ' + core.bytes(totalBytes);

		// Temperature display: 'grid' (default classic 2-col) or 'stack' (B-mode aligned with CPU/Mem/Storage)
		var tempLayout = (s.settings && s.settings.temp_layout === 'stack') ? 'stack' : 'grid';
		var temps = s.temperatures || { cpu: s.temperature, wifi: null, wifi_details: [] };
		var tempNodes = [];
		function makeTempGauge(gridLabel, stackLabel, val, tip) {
			var lvl = val >= 75 ? 'danger' : (val >= 62 ? 'warn' : 'ok');
			var pct = Math.max(8, Math.min(100, ((val - 20) / 70) * 100));
			var fill = el('div', 'mf-temp-fill');
			fill.style.clipPath = 'inset(0 ' + (100 - pct).toFixed(1) + '% 0 0 round 999px)';
			var gauge;
			if (tempLayout === 'stack') {
				gauge = add(el('div', 'mf-temp-gauge tone-' + lvl), [
					el('strong', 'mf-temp-v', val.toFixed(1) + '℃'),
					add(el('div', 'mf-temp-track'), [fill]),
					el('span', 'mf-temp-k', stackLabel)
				]);
			} else {
				gauge = add(el('div', 'mf-temp-gauge tone-' + lvl), [
					add(el('div', 'mf-temp-g-head'), [
						el('span', 'mf-temp-k', gridLabel),
						el('strong', 'mf-temp-v', val.toFixed(1) + '℃')
					]),
					add(el('div', 'mf-temp-track'), [fill])
				]);
			}
			if (tip) gauge.title = tip;
			return gauge;
		}
		if (temps.cpu != null)
			tempNodes.push(makeTempGauge('CPU', 'CPU Çekirdeği', temps.cpu, 'CPU sensör sıcaklığı (sağlıklı < 62℃)'));
		if (temps.wifi != null) {
			var wTip = (temps.wifi_details || []).map(function(d) {
				return d.band + ': ' + d.temp + '℃';
			}).join(' · ');
			tempNodes.push(makeTempGauge('Wi-Fi', 'Wi-Fi Radyo', temps.wifi, (wTip ? (wTip + ' · ') : '') + 'Kablosuz yonga sıcaklığı'));
		}
		if (!tempNodes.length)
			tempNodes.push(el('span', 'mf-note', 'Sıcaklık sensörü yok'));
		ui.hwCard.classList.toggle('is-temp-stack', tempLayout === 'stack');
		ui.tempGrid.className = 'mf-temp-grid' + (tempLayout === 'stack' ? ' is-stack' : (tempNodes.length <= 1 ? ' is-single' : ''));
		ui.tempGrid.replaceChildren.apply(ui.tempGrid, tempNodes);

		// 3-column Acceleration, Congestion Control & FullCone status tiles (hw=green, sw/sfe=yellow, off=dashed gray)
		var feat = s.features || {};
		function makeFeatTile(title, valueText, stateCls, tip) {
			var tile = add(el('div', 'mf-feat-tile ' + stateCls), [
				el('span', 'mf-feat-k', title),
				add(el('div', 'mf-feat-v-row'), [
					el('i', 'mf-feat-dot'),
					el('span', 'mf-feat-v', valueText)
				])
			]);
			if (tip) tile.title = tip;
			return tile;
		}
		var off = feat.offload || {};
		var offLabelMap = { hw: 'Donanım', sfe: 'SFE', sw: 'Yazılım' };
		var offText = off.enabled ? (offLabelMap[off.mode] || off.label || 'Açık') : 'Kapalı';
		var offCls = !off.enabled ? 'is-off' : (off.mode === 'hw' ? 'is-on' : 'is-warn');
		var cca = feat.congestion || {};
		var ccaAlgo = cca.algo ? String(cca.algo).toUpperCase() : 'Yok';
		var ccaText = cca.enabled ? (ccaAlgo + ' Etkin') : (ccaAlgo + ' Varsayılan');
		var fc = feat.fullcone || {};
		var fcOn = !!fc.enabled;

		ui.featuresWrap.replaceChildren(
			makeFeatTile('Akış Hızlandırma', offText, offCls, off.mode === 'hw' ? 'Donanım akış aktarımı etkin (en iyi performans)' : (off.enabled ? ('Etkin mod: ' + (off.label || offText)) : 'Donanım, SFE veya yazılım akış aktarımı kapalı')),
			makeFeatTile('Tıkanıklık Kontrolü', ccaText, cca.enabled ? 'is-on' : 'is-off', cca.enabled ? (ccaAlgo + ' TCP tıkanıklık kontrolü etkin') : ('Çekirdek varsayılanı ' + ccaAlgo + ' kullanılıyor')),
			makeFeatTile('FullCone NAT', fcOn ? 'Açık' : 'Kapalı', fcOn ? 'is-on' : 'is-off', fcOn ? 'FullCone NAT etkin' : 'FullCone NAT kapalı')
		);
		ui.featuresWrap.style.display = '';

		updateRadios(s.radios);
	}

	function schedule(ms) {
		clearTimeout(timer);
		if (!stopped)
			timer = setTimeout(tick, ms);
	}

	async function tick() {
		if (stopped || busy)
			return;
		if (document.hidden) {
			schedule(5000);
			return;
		}
		busy = true;
		var myEpoch = settingsEpoch;
		try {
			var askHistory = needHistory;
			var s = await api.snapshot(askHistory);
			if (myEpoch !== settingsEpoch)
				return;
			if (!s || !s.board || !s.wan)
				throw Error('Veri arabirimi kullanılamıyor');
			errorText = '';
			s._previous = last;
			updateView(s);
			last = Object.assign({}, s, { _previous: null, history: null });
			lastTickTime = s.time || Math.floor(Date.now() / 1000);
			if (first && window.location && window.location.hash === '#settings') {
				if (window.history && window.history.replaceState)
					window.history.replaceState(null, '', window.location.pathname + window.location.search);
				if (settingsModal)
					settingsModal.open();
			}
			first = false;
		} catch (e) {
			if (myEpoch !== settingsEpoch)
				return;
			errorText = 'Veri güncellenemedi: ' + (e.message || e);
			if (latest) {
				updateView(latest);
			} else {
				root.replaceChildren(el('div', 'mf-notice warn', errorText));
			}
		} finally {
			busy = false;
			schedule(myEpoch !== settingsEpoch ? 80 : 3000);
		}
	}

	root.appendChild(el('p', 'mf-note', 'Yönlendirici verileri okunuyor…'));
	tick();
	return cleanup;
}

return baseclass.extend({ mount: mount });
