'use strict';
'require view';
'require rpc';
'require maofan.core as core';

var SVG_NS = 'http://www.w3.org/2000/svg';

var ICONS = {
	globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
	router: 'M3 14h18a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zM6 17.5h.01M10 17.5h.01M16 17.5h2M7 14V7m10 7V7M5 5a3 3 0 0 1 4 0M15 5a3 3 0 0 1 4 0',
	ap: 'M12 18h.01M8.5 14.5a5 5 0 0 1 7 0M5 11a10 10 0 0 1 14 0M2 7.5a15 15 0 0 1 20 0',
	wired: 'M4 6h16v10H4zM8 16v3m8-3v3M9 10h.01M12 10h.01M15 10h.01',
	scan: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.2-4.2',
	plus: 'M12 5v14M5 12h14',
	refresh: 'M20 11a8 8 0 1 0 2 5.3M20 4v7h-7'
};

var callTopology = rpc.declare({
	object: 'maofan',
	method: 'topology',
	expect: {}
});

var callApDiscover = rpc.declare({
	object: 'maofan',
	method: 'ap_discover',
	expect: {}
});

var callApSave = rpc.declare({
	object: 'maofan',
	method: 'ap_save',
	params: ['action', 'ip', 'name', 'parent', 'link_type'],
	expect: {}
});

var callApTest = rpc.declare({
	object: 'maofan',
	method: 'ap_test',
	params: ['ip'],
	expect: {}
});

function el(tag, cls, text) {
	var n = document.createElement(tag);
	if (cls) n.className = cls;
	if (text != null) n.textContent = String(text);
	return n;
}

function add(parent, children) {
	(children || []).forEach(function(c) {
		if (c) parent.appendChild(c);
	});
	return parent;
}

function svgEl(tag, attrs) {
	var n = document.createElementNS(SVG_NS, tag);
	Object.keys(attrs || {}).forEach(function(k) {
		n.setAttribute(k, attrs[k]);
	});
	return n;
}

function makeIcon(name, cls) {
	var svg = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'mf-tp-ico ' + (cls || '') });
	svg.appendChild(svgEl('path', { d: ICONS[name] || ICONS.router }));
	return svg;
}

function formatUptime(sec) {
	if (sec == null || !Number.isFinite(sec) || sec < 0)
		return '—';
	var d = Math.floor(sec / 86400);
	var h = Math.floor((sec % 86400) / 3600);
	var m = Math.floor((sec % 3600) / 60);
	if (d > 0) return d + 'g ' + h + 's';
	if (h > 0) return h + 's ' + m + 'dk';
	return Math.max(1, m) + 'dk';
}

function bandClass(band) {
	var b = String(band || '').toLowerCase();
	if (b.indexOf('6') >= 0) return 'is-6g';
	if (b.indexOf('5') >= 0) return 'is-5g';
	if (b.indexOf('2.4') >= 0) return 'is-24g';
	return 'is-wifi';
}

function linkLabel(lt) {
	if (lt === 'relayd') return 'Wi-Fi · relayd';
	if (lt === 'wifi') return 'Wi-Fi Köprü';
	if (lt === 'mesh') return '802.11s Mesh';
	return 'Kablolu';
}

function signalClass(sig) {
	if (sig == null) return 'muted';
	if (sig >= -62) return 'ok';
	if (sig >= -75) return 'warn';
	return 'danger';
}

function copyText(text, btn) {
	if (!text) return;
	function done() {
		if (!btn) return;
		var orig = btn.textContent;
		btn.textContent = 'Kopyalandı ✓';
		setTimeout(function() { btn.textContent = orig; }, 1600);
	}
	if (navigator.clipboard && navigator.clipboard.writeText) {
		navigator.clipboard.writeText(text).then(done, fallback);
	} else {
		fallback();
	}
	function fallback() {
		var ta = document.createElement('textarea');
		ta.value = text;
		ta.style.position = 'fixed';
		ta.style.opacity = '0';
		document.body.appendChild(ta);
		ta.select();
		try { document.execCommand('copy'); done(); } catch (e) {}
		ta.remove();
	}
}

function ensureCss() {
	var existing = document.getElementById('mf-topology-css');
	var href = ((typeof L !== 'undefined' && L.resource)
		? L.resource('maofan/topology.css')
		: '/luci-static/resources/maofan/topology.css') + '?v=1.6.4';
	if (existing) {
		if (existing.getAttribute('href') !== href)
			existing.setAttribute('href', href);
		return;
	}
	var link = document.createElement('link');
	link.id = 'mf-topology-css';
	link.rel = 'stylesheet';
	link.href = href;
	document.head.appendChild(link);
}

return view.extend({
	load: function() {
		ensureCss();
		return callTopology().catch(function(e) {
			return { ok: false, error: e && e.message ? e.message : String(e) };
		});
	},

	render: function(initialData) {
		ensureCss();
		var root = el('div', 'mf-tp-wrap');
		var state = {
			data: initialData || {},
			expanded: {},
			timer: null,
			busy: false,
			pubKey: (initialData && initialData.ssh_pubkey) || ''
		};

		// Header bar
		var scanBtn = add(el('button', 'mf-tp-btn'), [makeIcon('scan', 'mf-tp-btn-ico'), el('span', '', 'AP Tara')]);
		scanBtn.type = 'button';
		var addBtn = add(el('button', 'mf-tp-btn mf-tp-btn-primary'), [makeIcon('plus', 'mf-tp-btn-ico'), el('span', '', 'AP Ekle')]);
		addBtn.type = 'button';
		var refreshBtn = add(el('button', 'mf-tp-btn'), [makeIcon('refresh', 'mf-tp-btn-ico'), el('span', '', 'Yenile')]);
		refreshBtn.type = 'button';

		var header = add(el('div', 'mf-tp-header'), [
			add(el('div', 'mf-tp-head-left'), [
				el('h2', 'mf-tp-h2', 'Ağ Topolojisi'),
				el('span', 'mf-tp-sub', 'Ağ geçidi, erişim noktaları (AP) ve canlı istemci dağılımı')
			]),
			add(el('div', 'mf-tp-head-actions'), [scanBtn, addBtn, refreshBtn])
		]);

		var statusNote = el('div', 'mf-tp-banner', '');
		statusNote.style.display = 'none';

		var canvas = el('div', 'mf-tp-canvas');

		// Modal for AP Discovery & Pairing / Edit
		var modalBackdrop = el('div', 'mf-tp-backdrop');
		modalBackdrop.style.display = 'none';
		var modalTitle = el('h3', 'mf-tp-modal-title', 'Access Point Ekle / Eşleştir');
		var modalClose = el('button', 'mf-tp-icon-btn', '✕');
		modalClose.type = 'button';

		var discSection = el('div', 'mf-tp-disc-box');
		var discList = el('div', 'mf-tp-disc-list');
		var discStatus = el('div', 'mf-tp-disc-status', '');
		add(discSection, [
			el('div', 'mf-tp-field-label', 'Ağda Bulunan OpenWrt AP Adayları'),
			discStatus,
			discList
		]);
		discSection.style.display = 'none';

		var ipInput = el('input', 'mf-tp-input');
		ipInput.type = 'text';
		ipInput.placeholder = 'örn. 192.168.1.2';

		var nameInput = el('input', 'mf-tp-input');
		nameInput.type = 'text';
		nameInput.maxLength = 48;
		nameInput.placeholder = 'örn. Salon AP / ZTE MF297D';

		var parentSelect = el('select', 'mf-tp-input');
		var linkSelect = el('select', 'mf-tp-input');
		[
			['auto', 'Otomatik Algıla (Varsayılan)'],
			['wired', 'Kablolu (Ethernet)'],
			['relayd', 'Wi-Fi Köprü (relayd)'],
			['wifi', 'Wi-Fi (WDS)'],
			['mesh', '802.11s Mesh']
		].forEach(function(pair) {
			var o = el('option', '', pair[1]);
			o.value = pair[0];
			linkSelect.appendChild(o);
		});

		var cmdCode = el('code', 'mf-tp-cmd-code', '');
		var copyCmdBtn = el('button', 'mf-tp-btn mf-tp-btn-sm', 'Kopyala');
		copyCmdBtn.type = 'button';
		copyCmdBtn.onclick = function() {
			copyText(cmdCode.textContent, copyCmdBtn);
		};

		var pairBox = add(el('div', 'mf-tp-pair-box'), [
			add(el('div', 'mf-tp-pair-head'), [
				el('span', 'mf-tp-field-label', 'Tek Seferlik SSH Anahtar Eşleştirme Komutu (AP üzerinde çalıştırın)'),
				copyCmdBtn
			]),
			cmdCode,
			el('div', 'mf-tp-pair-hint', 'Parola saklanmaz; yalnızca yönlendiricinin SSH ortak anahtarı AP üzerine salt-okunur sorgu için eklenir.')
		]);

		function updatePairCmd() {
			var ip = ipInput.value.trim() || '<AP_IP>';
			var pk = state.pubKey || '<ANAHTAR_YOK>';
			cmdCode.textContent = 'ssh root@' + ip + ' "mkdir -p /etc/dropbear && echo \'' + pk + '\' >> /etc/dropbear/authorized_keys"';
		}
		ipInput.oninput = updatePairCmd;

		var modalMsg = el('div', 'mf-tp-msg', '');
		modalMsg.style.display = 'none';

		function showModalMsg(text, kind) {
			if (!text) {
				modalMsg.style.display = 'none';
				return;
			}
			modalMsg.className = 'mf-tp-msg is-' + (kind || 'info');
			modalMsg.textContent = text;
			modalMsg.style.display = '';
		}

		var testBtn = el('button', 'mf-tp-btn', 'Bağlantıyı Test Et');
		testBtn.type = 'button';
		var delBtn = el('button', 'mf-tp-btn mf-tp-btn-danger', 'Sil');
		delBtn.type = 'button';
		delBtn.style.display = 'none';
		var saveBtn = el('button', 'mf-tp-btn mf-tp-btn-primary', 'Kaydet');
		saveBtn.type = 'button';

		var modalBox = add(el('div', 'mf-tp-modal'), [
			add(el('div', 'mf-tp-modal-head'), [modalTitle, modalClose]),
			add(el('div', 'mf-tp-modal-body'), [
				discSection,
				add(el('div', 'mf-tp-form-grid'), [
					add(el('div', 'mf-tp-field'), [el('label', 'mf-tp-field-label', 'AP IPv4 Adresi'), ipInput]),
					add(el('div', 'mf-tp-field'), [el('label', 'mf-tp-field-label', 'Görünen Ad'), nameInput]),
					add(el('div', 'mf-tp-field'), [el('label', 'mf-tp-field-label', 'Bağlı Olduğu Üst Cihaz'), parentSelect]),
					add(el('div', 'mf-tp-field'), [el('label', 'mf-tp-field-label', 'Bağlantı Türü'), linkSelect])
				]),
				pairBox,
				modalMsg
			]),
			add(el('div', 'mf-tp-modal-foot'), [
				delBtn,
				add(el('div', 'mf-tp-modal-foot-right'), [testBtn, saveBtn])
			])
		]);

		modalBackdrop.appendChild(modalBox);
		add(root, [header, statusNote, canvas, modalBackdrop]);

		function populateParentOptions(excludeIp, selectedParent) {
			parentSelect.replaceChildren();
			var autoOpt = el('option', '', 'Otomatik Algıla (Varsayılan)');
			autoOpt.value = 'auto';
			parentSelect.appendChild(autoOpt);
			var gw = (state.data && state.data.gateway) || {};
			var gwOpt = el('option', '', (gw.hostname || 'Ana Yönlendirici') + ' (' + (gw.ip || '192.168.1.1') + ')');
			gwOpt.value = 'gateway';
			parentSelect.appendChild(gwOpt);
			((state.data && state.data.aps) || []).forEach(function(ap) {
				if (ap.ip === excludeIp) return;
				var o = el('option', '', ap.name + ' (' + ap.ip + ')');
				o.value = ap.ip;
				parentSelect.appendChild(o);
			});
			parentSelect.value = selectedParent || 'auto';
			if (!parentSelect.value) parentSelect.value = 'auto';
		}

		function openModal(ap, runDiscovery) {
			showModalMsg('');
			discSection.style.display = runDiscovery ? '' : 'none';
			if (ap) {
				modalTitle.textContent = 'Access Point Düzenle';
				ipInput.value = ap.ip || '';
				ipInput.readOnly = true;
				nameInput.value = ap.name || '';
				populateParentOptions(ap.ip, ap.parent_cfg || 'auto');
				linkSelect.value = ap.link_type_cfg || 'auto';
				delBtn.style.display = '';
			} else {
				modalTitle.textContent = runDiscovery ? 'Otomatik AP Keşfi ve Eşleştirme' : 'Access Point Ekle';
				ipInput.value = '';
				ipInput.readOnly = false;
				nameInput.value = '';
				populateParentOptions('', 'auto');
				linkSelect.value = 'auto';
				delBtn.style.display = 'none';
			}
			updatePairCmd();
			modalBackdrop.style.display = 'flex';
			if (runDiscovery)
				runApDiscovery();
		}

		function closeModal() {
			modalBackdrop.style.display = 'none';
		}

		modalClose.onclick = closeModal;
		modalBackdrop.onclick = function(ev) {
			if (ev.target === modalBackdrop) closeModal();
		};

		async function runApDiscovery() {
			discList.replaceChildren();
			discStatus.textContent = 'Yerel ağdaki OpenWrt AP adayları taranıyor…';
			try {
				var res = await callApDiscover();
				if (res && res.ssh_pubkey) {
					state.pubKey = res.ssh_pubkey;
					updatePairCmd();
				}
				var list = (res && res.candidates) || [];
				if (!list.length) {
					discStatus.textContent = 'Otomatik taramada yeni OpenWrt AP adayı bulunamadı. Aşağıdan IP ile elle ekleyebilirsiniz.';
					return;
				}
				discStatus.textContent = list.length + ' OpenWrt cihazı bulundu. Seçip eşleştirin:';
				list.forEach(function(c) {
					var badgeCls = c.configured ? 'muted' : (c.ssh_ready ? 'ok' : 'warn');
					var badgeTxt = c.configured ? 'Ekli' : (c.ssh_ready ? 'SSH Hazır' : 'Anahtar Gerekli');
					var pickBtn = el('button', 'mf-tp-btn mf-tp-btn-sm', c.configured ? 'Düzenle' : 'Seç');
					pickBtn.type = 'button';
					pickBtn.onclick = function() {
						ipInput.readOnly = false;
						ipInput.value = c.ip;
						nameInput.value = c.name && c.name !== c.ip ? c.name : ('AP-' + c.ip.split('.').pop());
						updatePairCmd();
						if (c.ssh_ready)
							showModalMsg('SSH anahtarı zaten eşleşmiş, doğrudan Kaydet diyebilirsiniz.', 'ok');
						else
							showModalMsg('Aşağıdaki eşleştirme komutunu AP üzerinde bir kez çalıştırıp "Bağlantıyı Test Et" deyin.', 'info');
					};
					var row = add(el('div', 'mf-tp-disc-row'), [
						add(el('div', 'mf-tp-disc-info'), [
							el('strong', '', c.name || c.ip),
							el('span', 'mf-tp-muted', c.ip + (c.mac ? (' · ' + c.mac) : ''))
						]),
						add(el('div', 'mf-tp-disc-right'), [
							el('span', 'mf-tp-pill is-' + badgeCls, badgeTxt),
							pickBtn
						])
					]);
					discList.appendChild(row);
				});
			} catch (e) {
				discStatus.textContent = 'Tarama hatası: ' + (e.message || e);
			}
		}

		testBtn.onclick = async function() {
			var ip = ipInput.value.trim();
			if (!ip) {
				showModalMsg('Önce bir IPv4 adresi girin.', 'err');
				return;
			}
			testBtn.disabled = true;
			testBtn.textContent = 'Test ediliyor…';
			showModalMsg('');
			try {
				var res = await callApTest(ip);
				if (res && res.reachable) {
					if (!nameInput.value.trim() && res.hostname)
						nameInput.value = res.hostname;
					showModalMsg('Bağlantı başarılı: ' + (res.hostname || ip) + ' (' + (res.model || 'OpenWrt') + ', ' + (res.radios_count || 0) + ' radyo)', 'ok');
				} else {
					showModalMsg((res && res.error) || 'Bağlantı kurulamadı', 'err');
				}
			} catch (e) {
				showModalMsg('Test hatası: ' + (e.message || e), 'err');
			} finally {
				testBtn.disabled = false;
				testBtn.textContent = 'Bağlantıyı Test Et';
			}
		};

		saveBtn.onclick = async function() {
			var ip = ipInput.value.trim();
			if (!ip) {
				showModalMsg('Geçerli bir IPv4 adresi girin.', 'err');
				return;
			}
			saveBtn.disabled = true;
			saveBtn.textContent = 'Kaydediliyor…';
			try {
				var res = await callApSave('save', ip, nameInput.value.trim(), parentSelect.value || 'gateway', linkSelect.value || 'wired');
				if (!res || !res.ok)
					throw Error((res && res.error) || 'Kaydedilemedi');
				closeModal();
				refreshData();
			} catch (e) {
				showModalMsg('Kaydetme hatası: ' + (e.message || e), 'err');
			} finally {
				saveBtn.disabled = false;
				saveBtn.textContent = 'Kaydet';
			}
		};

		delBtn.onclick = async function() {
			var ip = ipInput.value.trim();
			if (!ip) return;
			delBtn.disabled = true;
			try {
				await callApSave('delete', ip, '', '', '');
				closeModal();
				refreshData();
			} catch (e) {
				showModalMsg('Silme hatası: ' + (e.message || e), 'err');
			} finally {
				delBtn.disabled = false;
			}
		};

		var currentTreeEl = null;
		var currentSvgEl = null;
		var currentGwCard = null;
		var currentWanCards = [];
		var currentBranchTargets = [];

		function drawBezierLines() {
			if (!currentTreeEl || !currentSvgEl || !currentGwCard)
				return;
			var rect = currentTreeEl.getBoundingClientRect();
			if (rect.width < 680) {
				currentSvgEl.replaceChildren();
				return;
			}
			var w = Math.ceil(rect.width);
			var h = Math.ceil(rect.height);
			currentSvgEl.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
			currentSvgEl.setAttribute('width', w);
			currentSvgEl.setAttribute('height', h);
			currentSvgEl.replaceChildren();

			var gwRect = currentGwCard.getBoundingClientRect();
			var gwLeftX = gwRect.left - rect.left;
			var gwRightX = gwRect.right - rect.left;
			var gwMidY = (gwRect.top + gwRect.bottom) / 2 - rect.top;

			// Draw curves from each WAN card -> Gateway left
			currentWanCards.forEach(function(item) {
				var r = item.el.getBoundingClientRect();
				var x1 = r.right - rect.left;
				var y1 = (r.top + r.bottom) / 2 - rect.top;
				var x2 = gwLeftX;
				var y2 = gwMidY;
				var cx = (x1 + x2) / 2;
				var d = 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
					' C ' + cx.toFixed(1) + ' ' + y1.toFixed(1) + ', ' +
					cx.toFixed(1) + ' ' + y2.toFixed(1) + ', ' +
					x2.toFixed(1) + ' ' + y2.toFixed(1);
				currentSvgEl.appendChild(svgEl('path', {
					d: d,
					class: 'mf-tp-wire' + (item.up ? ' is-up' : ' is-down')
				}));
				if (item.up) {
					currentSvgEl.appendChild(svgEl('path', {
						d: d,
						class: 'mf-tp-wire-flow'
					}));
				}
			});

			// Draw smooth fan curves from Gateway right -> each branch card left
			currentBranchTargets.forEach(function(item) {
				var r = item.el.getBoundingClientRect();
				if (!r.height) return;
				var x1 = gwRightX;
				var y1 = gwMidY;
				var x2 = r.left - rect.left;
				var y2 = (r.top + Math.min(r.bottom, r.top + 52)) / 2 - rect.top;
				var dx = Math.max(24, (x2 - x1) * 0.52);
				var d = 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
					' C ' + (x1 + dx).toFixed(1) + ' ' + y1.toFixed(1) + ', ' +
					(x2 - dx).toFixed(1) + ' ' + y2.toFixed(1) + ', ' +
					x2.toFixed(1) + ' ' + y2.toFixed(1);
				currentSvgEl.appendChild(svgEl('path', {
					d: d,
					class: 'mf-tp-wire' + (item.active ? ' is-up' : '')
				}));
				if (item.active) {
					currentSvgEl.appendChild(svgEl('path', {
						d: d,
						class: 'mf-tp-wire-flow is-branch'
					}));
				}
				currentSvgEl.appendChild(svgEl('circle', {
					cx: x2.toFixed(1),
					cy: y2.toFixed(1),
					r: '3',
					class: 'mf-tp-wire-node' + (item.active ? ' is-up' : '')
				}));
			});
		}

		function scheduleRedraw() {
			requestAnimationFrame(drawBezierLines);
		}

		if (typeof window !== 'undefined') {
			window.addEventListener('resize', scheduleRedraw);
		}

		function renderRadioSection(radio, keyPrefix) {
			var ssids = radio.ssids || [];
			var totalClients = 0;
			ssids.forEach(function(s) { totalClients += (s.clients || []).length; });
			var metaParts = [];
			if (radio.channel) metaParts.push('Kanal ' + radio.channel);
			if (radio.width) metaParts.push(radio.width);

			function buildClientList(clients, isOpen, extraCls) {
				var clBox = el('div', 'mf-tp-client-list' + (extraCls ? (' ' + extraCls) : ''));
				clBox.style.display = isOpen ? '' : 'none';
				clients.forEach(function(c) {
					var sigBadge = c.signal != null
						? el('span', 'mf-tp-sig is-' + signalClass(c.signal), c.signal + ' dBm')
						: null;
					var rateTxt = (c.rx != null || c.tx != null)
						? ('↓ ' + core.rate(c.rx || 0) + ' · ↑ ' + core.rate(c.tx || 0))
						: (c.rx_rate ? (Math.round(c.rx_rate) + ' Mbps') : '');
					var blkBadge = c.blocked ? el('span', 'mf-tp-blk', 'İnternet Kesik') : null;
					clBox.appendChild(add(el('div', 'mf-tp-client-line'), [
						add(el('div', 'mf-tp-client-left'), [
							el('span', 'mf-tp-client-name', c.name || c.mac),
							blkBadge,
							el('span', 'mf-tp-client-ip', c.ip || c.mac)
						]),
						add(el('div', 'mf-tp-client-right'), [
							sigBadge,
							rateTxt ? el('span', 'mf-tp-client-rate', rateTxt) : null
						])
					]));
				});
				return clBox;
			}

			var sec = el('div', 'mf-tp-radio');

			// Single-SSID radio: merge SSID directly next to band pill to save a row
			if (ssids.length === 1) {
				var s0 = ssids[0];
				var clients0 = s0.clients || [];
				var expKey0 = keyPrefix + '|' + (s0.device || s0.ssid);
				var isOpen0 = state.expanded[expKey0] !== undefined ? !!state.expanded[expKey0] : (clients0.length > 0 && clients0.length <= 6);
				var cntEl0 = el('span', 'mf-tp-radio-cnt', clients0.length + ' cihaz' + (clients0.length ? (isOpen0 ? ' ▾' : ' ▸') : ''));
				var head0 = add(el('div', 'mf-tp-radio-head' + (clients0.length ? ' is-clickable' : '')), [
					el('span', 'mf-tp-band ' + bandClass(radio.band), radio.band || 'Wi-Fi'),
					el('strong', 'mf-tp-ssid-name', s0.ssid || s0.device),
					metaParts.length ? el('span', 'mf-tp-radio-meta', '· ' + metaParts.join(' · ')) : null,
					cntEl0
				]);
				sec.appendChild(head0);
				if (clients0.length) {
					var clBox0 = buildClientList(clients0, isOpen0, 'is-wired-list');
					sec.appendChild(clBox0);
					head0.onclick = function() {
						var next = clBox0.style.display === 'none';
						state.expanded[expKey0] = next;
						clBox0.style.display = next ? '' : 'none';
						cntEl0.textContent = clients0.length + ' cihaz ' + (next ? '▾' : '▸');
						scheduleRedraw();
					};
				}
				return sec;
			}

			sec.appendChild(add(el('div', 'mf-tp-radio-head'), [
				el('span', 'mf-tp-band ' + bandClass(radio.band), radio.band || 'Wi-Fi'),
				el('span', 'mf-tp-radio-meta', metaParts.join(' · ')),
				el('span', 'mf-tp-radio-cnt', totalClients + ' istemci')
			]));

			var list = el('div', 'mf-tp-ssid-list');
			ssids.forEach(function(s) {
				var clients = s.clients || [];
				var expKey = keyPrefix + '|' + (s.device || s.ssid);
				var isOpen = state.expanded[expKey] !== undefined ? !!state.expanded[expKey] : (clients.length > 0 && clients.length <= 6);

				var item = el('div', 'mf-tp-ssid-item');
				var row = add(el('div', 'mf-tp-ssid-row' + (clients.length ? ' is-clickable' : '')), [
					el('span', 'mf-tp-ssid-caret', clients.length ? (isOpen ? '▾' : '▸') : '·'),
					el('strong', 'mf-tp-ssid-name', s.ssid || s.device),
					el('span', 'mf-tp-ssid-cnt', clients.length + ' cihaz')
				]);
				item.appendChild(row);

				if (clients.length) {
					var clBox = buildClientList(clients, isOpen, '');
					item.appendChild(clBox);
					row.onclick = function() {
						var next = clBox.style.display === 'none';
						state.expanded[expKey] = next;
						clBox.style.display = next ? '' : 'none';
						row.firstChild.textContent = next ? '▾' : '▸';
						scheduleRedraw();
					};
				}
				list.appendChild(item);
			});
			sec.appendChild(list);
			return sec;
		}

		function renderApTreeNode(ap, allAps, depth) {
			var wrap = el('div', 'mf-tp-ap-wrap');
			var card = el('div', 'mf-tp-branch-card' + (ap.online ? '' : ' is-offline'));

			var editBtn = el('button', 'mf-tp-mini-btn', 'Düzenle');
			editBtn.type = 'button';
			editBtn.onclick = function() { openModal(ap, false); };

			var head = add(el('div', 'mf-tp-branch-head'), [
				add(el('div', 'mf-tp-branch-id'), [
					add(el('span', 'mf-tp-badge-ico is-ap'), [makeIcon('ap', '')]),
					add(el('div', 'mf-tp-branch-titles'), [
						add(el('div', 'mf-tp-branch-title-row'), [
							el('i', 'mf-tp-dot ' + (ap.online ? 'is-up' : 'is-down')),
							el('strong', 'mf-tp-branch-name', ap.name || ap.hostname || ap.ip),
							el('span', 'mf-tp-pill is-link', linkLabel(ap.link_type))
						]),
						el('span', 'mf-tp-branch-sub', ap.ip + (ap.model ? (' · ' + ap.model) : '') + (ap.online && ap.uptime != null ? (' · ' + formatUptime(ap.uptime)) : ''))
					])
				]),
				add(el('div', 'mf-tp-branch-right'), [
					ap.online ? el('span', 'mf-tp-count-pill', (ap.client_count || 0) + ' istemci') : el('span', 'mf-tp-err-txt', ap.error || 'Çevrimdışı'),
					editBtn
				])
			]);
			card.appendChild(head);

			var apWired = ap.wired_clients || [];
			if (ap.online && ((ap.radios || []).length || apWired.length)) {
				var body = el('div', 'mf-tp-branch-body');
				(ap.radios || []).forEach(function(r, idx) {
					body.appendChild(renderRadioSection(r, ap.ip + '|' + idx));
				});
				if (apWired.length) {
					var wSec = el('div', 'mf-tp-radio');
					wSec.appendChild(add(el('div', 'mf-tp-radio-head'), [
						el('span', 'mf-tp-band is-wired', 'Kablolu LAN'),
						el('span', 'mf-tp-radio-meta', 'Ethernet portları'),
						el('span', 'mf-tp-radio-cnt', apWired.length + ' cihaz')
					]));
					var wList = el('div', 'mf-tp-client-list is-wired-list');
					apWired.forEach(function(c) {
						var rateTxt = (c.rx != null || c.tx != null)
							? ('↓ ' + core.rate(c.rx || 0) + ' · ↑ ' + core.rate(c.tx || 0))
							: '';
						wList.appendChild(add(el('div', 'mf-tp-client-line'), [
							add(el('div', 'mf-tp-client-left'), [
								c.port ? el('span', 'mf-tp-pill is-link', c.port) : null,
								el('span', 'mf-tp-client-name', c.name || c.mac),
								c.blocked ? el('span', 'mf-tp-blk', 'İnternet Kesik') : null,
								el('span', 'mf-tp-client-ip', c.ip || c.mac)
							]),
							add(el('div', 'mf-tp-client-right'), [
								rateTxt ? el('span', 'mf-tp-client-rate', rateTxt) : null
							])
						]));
					});
					wSec.appendChild(wList);
					body.appendChild(wSec);
				}
				card.appendChild(body);
			} else if (ap.online) {
				card.appendChild(el('div', 'mf-tp-empty-sub', 'Etkin Wi-Fi radyosu bulunamadı'));
			}

			wrap.appendChild(card);

			if (depth < 4) {
				var children = allAps.filter(function(child) { return child.parent === ap.ip; });
				if (children.length) {
					var subBranch = el('div', 'mf-tp-sub-branch');
					children.forEach(function(ch) {
						subBranch.appendChild(renderApTreeNode(ch, allAps, depth + 1).wrap);
					});
					wrap.appendChild(subBranch);
				}
			}
			return { wrap: wrap, card: card };
		}

		function renderTopology(d) {
			state.data = d || {};
			if (d && d.ssh_pubkey)
				state.pubKey = d.ssh_pubkey;

			if (!d || d.ok === false) {
				statusNote.textContent = 'Topoloji verisi okunamadı: ' + ((d && d.error) || 'Bilinmeyen hata');
				statusNote.style.display = '';
				return;
			}
			statusNote.style.display = 'none';

			currentWanCards = [];
			currentBranchTargets = [];

			// 1. Left column: WANs
			var wanCol = el('div', 'mf-tp-col-wan');
			var wans = d.wans || [];
			var primaryRate = null;
			if (!wans.length) {
				var emptyWan = add(el('div', 'mf-tp-node-card'), [
					add(el('span', 'mf-tp-node-ico'), [makeIcon('globe', '')]),
					add(el('div', 'mf-tp-node-info'), [
						el('span', 'mf-tp-node-k', 'DIŞ AĞ'),
						el('strong', 'mf-tp-node-v', 'WAN Yok')
					])
				]);
				wanCol.appendChild(emptyWan);
				currentWanCards.push({ el: emptyWan, up: false });
			} else {
				wans.forEach(function(w) {
					if (!primaryRate && (w.rx != null || w.tx != null))
						primaryRate = {
							rx: w.rx || 0,
							tx: w.tx || 0,
							device: w.device || w.name || '',
							latency_ms: w.latency_ms
						};
					var wCard = add(el('div', 'mf-tp-node-card' + (w.up ? '' : ' is-offline')), [
						add(el('span', 'mf-tp-node-ico' + (w.up ? ' is-up' : '')), [makeIcon('globe', '')]),
						add(el('div', 'mf-tp-node-info'), [
							add(el('div', 'mf-tp-node-top'), [
								el('i', 'mf-tp-dot ' + (w.up ? 'is-up' : 'is-down')),
								el('span', 'mf-tp-node-k', w.label || w.name)
							]),
							el('strong', 'mf-tp-node-v', w.ip || (w.up ? 'Bağlı' : 'Çevrimdışı')),
							el('span', 'mf-tp-node-sub', w.proto ? String(w.proto).toUpperCase() : '')
						])
					]);
					wanCol.appendChild(wCard);
					currentWanCards.push({ el: wCard, up: !!w.up });
				});
			}

			// Live throughput pill sitting cleanly above/below the WAN->GW wire
			var wanGap = el('div', 'mf-tp-gap-wan');
			if (primaryRate) {
				var downP = core.rateParts(primaryRate.rx);
				var upP = core.rateParts(primaryRate.tx);
				var linkSubParts = [];
				if (primaryRate.device) linkSubParts.push(primaryRate.device);
				if (primaryRate.latency_ms != null && Number.isFinite(primaryRate.latency_ms)) {
					linkSubParts.push(primaryRate.latency_ms < 1 ? '<1 ms' : (Math.round(primaryRate.latency_ms) + ' ms'));
				}
				wanGap.appendChild(add(el('div', 'mf-tp-rate-pill'), [
					add(el('div', 'mf-tp-rate-row is-down'), [
						el('span', 'mf-tp-rate-arrow', '↓'),
						el('strong', 'mf-tp-rate-num', downP.num),
						el('span', 'mf-tp-rate-unit', downP.unit)
					]),
					add(el('div', 'mf-tp-rate-bottom'), [
						add(el('div', 'mf-tp-rate-row is-up'), [
							el('span', 'mf-tp-rate-arrow', '↑'),
							el('strong', 'mf-tp-rate-num', upP.num),
							el('span', 'mf-tp-rate-unit', upP.unit)
						]),
						linkSubParts.length ? el('div', 'mf-tp-rate-meta', linkSubParts.join(' · ')) : null
					])
				]));
			}

			// 2. Center column: Gateway hero node
			var gw = d.gateway || {};
			var totalApClients = 0;
			(d.aps || []).forEach(function(a) { totalApClients += (a.client_count || 0); });
			var totalWired = (d.wired_clients || []).length;
			var gwCard = add(el('div', 'mf-tp-node-card is-gateway'), [
				add(el('span', 'mf-tp-node-ico is-hero'), [makeIcon('router', '')]),
				add(el('div', 'mf-tp-node-info'), [
					el('span', 'mf-tp-node-k', 'ANA YÖNLENDİRİCİ'),
					el('strong', 'mf-tp-node-v', gw.hostname || 'OpenWrt'),
					el('span', 'mf-tp-node-sub', (gw.ip || '192.168.1.1') + ' · ' + formatUptime(gw.uptime)),
					el('span', 'mf-tp-node-sub', (d.aps || []).length + ' AP · ' + (totalApClients + totalWired) + ' cihaz')
				])
			]);
			currentGwCard = gwCard;

			// 3. Right column: Branch cards (Gateway Wi-Fi + APs + Wired)
			var branchCol = el('div', 'mf-tp-col-branches');

			if ((gw.radios || []).length) {
				var gwWifiCard = el('div', 'mf-tp-branch-card');
				var gwWifiBody = el('div', 'mf-tp-branch-body');
				gw.radios.forEach(function(r, idx) {
					gwWifiBody.appendChild(renderRadioSection(r, 'gw|' + idx));
				});
				gwWifiCard.appendChild(gwWifiBody);
				branchCol.appendChild(gwWifiCard);
				currentBranchTargets.push({ el: gwWifiCard, active: true });
			}

			var aps = d.aps || [];
			var apIpSet = {};
			aps.forEach(function(a) { apIpSet[a.ip] = true; });
			var rootAps = aps.filter(function(a) { return !a.parent || a.parent === 'gateway' || !apIpSet[a.parent]; });
			rootAps.forEach(function(ap) {
				var built = renderApTreeNode(ap, aps, 0);
				branchCol.appendChild(built.wrap);
				currentBranchTargets.push({ el: built.card, active: !!ap.online });
			});

			if (!aps.length) {
				var emptyApBtn = el('button', 'mf-tp-btn mf-tp-btn-sm mf-tp-btn-primary', 'AP Tara ve Ekle');
				emptyApBtn.type = 'button';
				emptyApBtn.onclick = function() { openModal(null, true); };
				var promptEl = add(el('div', 'mf-tp-ap-prompt'), [
					add(el('div', ''), [
						el('strong', '', 'Henüz Access Point eklenmedi'),
						el('div', 'mf-tp-muted', 'Ağdaki OpenWrt AP cihazlarını tarayıp SSID ve istemci dağılımını görebilirsiniz.')
					]),
					emptyApBtn
				]);
				branchCol.appendChild(promptEl);
				currentBranchTargets.push({ el: promptEl, active: false });
			}

			// Wired / Direct LAN Clients card
			var wired = d.wired_clients || [];
			var wiredOpen = state.expanded['__wired__'] !== false;
			var wiredCard = el('div', 'mf-tp-branch-card');
			var wiredHead = add(el('div', 'mf-tp-branch-head is-clickable'), [
				add(el('div', 'mf-tp-branch-id'), [
					add(el('span', 'mf-tp-badge-ico'), [makeIcon('wired', '')]),
					add(el('div', 'mf-tp-branch-titles'), [
						add(el('div', 'mf-tp-branch-title-row'), [
							el('strong', 'mf-tp-branch-name', 'Kablolu / Yerel Ağ'),
							el('span', 'mf-tp-pill is-link', gw.lan_dev || 'br-lan')
						]),
						el('span', 'mf-tp-branch-sub', 'Doğrudan bağlı istemciler')
					])
				]),
				el('span', 'mf-tp-count-pill', wired.length + ' cihaz ' + (wiredOpen ? '▾' : '▸'))
			]);
			var wiredList = el('div', 'mf-tp-client-list is-wired-list');
			wiredList.style.display = wiredOpen ? '' : 'none';
			if (!wired.length) {
				wiredList.appendChild(el('div', 'mf-tp-empty-sub', 'Doğrudan bağlı kablolu cihaz yok'));
			} else {
				wired.forEach(function(c) {
					var rateTxt = (c.rx != null || c.tx != null)
						? ('↓ ' + core.rate(c.rx || 0) + ' · ↑ ' + core.rate(c.tx || 0))
						: '';
					var blkBadge = c.blocked ? el('span', 'mf-tp-blk', 'İnternet Kesik') : null;
					var relBadge = c.relayed ? el('span', 'mf-tp-pill is-link', 'relayd') : null;
					wiredList.appendChild(add(el('div', 'mf-tp-client-line'), [
						add(el('div', 'mf-tp-client-left'), [
							el('span', 'mf-tp-client-name', c.name || c.mac),
							relBadge,
							blkBadge,
							el('span', 'mf-tp-client-ip', c.ip || c.mac)
						]),
						add(el('div', 'mf-tp-client-right'), [
							rateTxt ? el('span', 'mf-tp-client-rate', rateTxt) : null
						])
					]));
				});
			}
			wiredHead.onclick = function() {
				state.expanded['__wired__'] = !(state.expanded['__wired__'] !== false);
				var open = state.expanded['__wired__'] !== false;
				wiredList.style.display = open ? '' : 'none';
				wiredHead.lastChild.textContent = wired.length + ' cihaz ' + (open ? '▾' : '▸');
				scheduleRedraw();
			};
			add(wiredCard, [wiredHead, wiredList]);
			branchCol.appendChild(wiredCard);
			currentBranchTargets.push({ el: wiredCard, active: wired.length > 0 });

			var svgOverlay = svgEl('svg', { class: 'mf-tp-svg-layer', 'aria-hidden': 'true' });
			var tree = add(el('div', 'mf-tp-tree'), [
				svgOverlay,
				wanCol,
				wanGap,
				gwCard,
				el('div', 'mf-tp-gap-fan'),
				branchCol
			]);
			currentTreeEl = tree;
			currentSvgEl = svgOverlay;
			canvas.replaceChildren(tree);
			scheduleRedraw();
		}

		async function refreshData() {
			if (state.busy) return;
			state.busy = true;
			refreshBtn.disabled = true;
			try {
				var res = await callTopology();
				renderTopology(res);
			} catch (e) {
				statusNote.textContent = 'Yenileme hatası: ' + (e.message || e);
				statusNote.style.display = '';
			} finally {
				state.busy = false;
				refreshBtn.disabled = false;
			}
		}

		scanBtn.onclick = function() { openModal(null, true); };
		addBtn.onclick = function() { openModal(null, false); };
		refreshBtn.onclick = refreshData;

		renderTopology(initialData);

		state.timer = setInterval(function() {
			if (!document.hidden && modalBackdrop.style.display === 'none')
				refreshData();
		}, 6000);

		return root;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
