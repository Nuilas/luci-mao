'use strict';
'require view';
'require rpc';
'require maofan.core as core';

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
	if (document.getElementById('mf-topology-css'))
		return;
	var link = document.createElement('link');
	link.id = 'mf-topology-css';
	link.rel = 'stylesheet';
	link.href = (typeof L !== 'undefined' && L.resource)
		? L.resource('maofan/topology.css')
		: '/luci-static/resources/maofan/topology.css';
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
		var scanBtn = el('button', 'mf-tp-btn', 'AP Tara');
		scanBtn.type = 'button';
		var addBtn = el('button', 'mf-tp-btn mf-tp-btn-primary', '+ AP Ekle');
		addBtn.type = 'button';
		var refreshBtn = el('button', 'mf-tp-btn', 'Yenile');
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
			parentSelect.value = selectedParent || 'gateway';
			if (!parentSelect.value) parentSelect.value = 'gateway';
		}

		function openModal(ap, runDiscovery) {
			showModalMsg('');
			discSection.style.display = runDiscovery ? '' : 'none';
			if (ap) {
				modalTitle.textContent = 'Access Point Düzenle';
				ipInput.value = ap.ip || '';
				ipInput.readOnly = true;
				nameInput.value = ap.name || '';
				populateParentOptions(ap.ip, ap.parent || 'gateway');
				linkSelect.value = ap.link_type || 'wired';
				delBtn.style.display = '';
			} else {
				modalTitle.textContent = runDiscovery ? 'Otomatik AP Keşfi ve Eşleştirme' : 'Access Point Ekle';
				ipInput.value = '';
				ipInput.readOnly = false;
				nameInput.value = '';
				populateParentOptions('', 'gateway');
				linkSelect.value = 'wired';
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

		function renderRadioBlock(radio, keyPrefix) {
			var totalClients = 0;
			(radio.ssids || []).forEach(function(s) { totalClients += (s.clients || []).length; });
			var metaParts = [];
			if (radio.channel) metaParts.push('Kanal ' + radio.channel);
			if (radio.width) metaParts.push(radio.width);

			var block = el('div', 'mf-tp-group');
			var head = add(el('div', 'mf-tp-group-head'), [
				el('span', 'mf-tp-band ' + bandClass(radio.band), radio.band || 'Wi-Fi'),
				el('span', 'mf-tp-group-meta', metaParts.join(' · ')),
				el('span', 'mf-tp-group-cnt', totalClients + ' istemci')
			]);
			block.appendChild(head);

			var ssidList = el('div', 'mf-tp-ssid-list');
			(radio.ssids || []).forEach(function(s) {
				var clients = s.clients || [];
				var expKey = keyPrefix + '|' + (s.device || s.ssid);
				var isOpen = !!state.expanded[expKey];

				var row = el('div', 'mf-tp-ssid-row' + (clients.length ? ' is-clickable' : ''));
				var main = add(el('div', 'mf-tp-ssid-main'), [
					el('span', 'mf-tp-ssid-arrow', clients.length ? (isOpen ? '▾' : '▸') : '·'),
					el('strong', 'mf-tp-ssid-name', s.ssid || s.device),
					el('span', 'mf-tp-ssid-cnt', clients.length + ' cihaz')
				]);
				row.appendChild(main);

				if (clients.length) {
					var clBox = el('div', 'mf-tp-clients');
					clBox.style.display = isOpen ? '' : 'none';
					clients.forEach(function(c) {
						var sigBadge = c.signal != null
							? el('span', 'mf-tp-sig is-' + signalClass(c.signal), c.signal + ' dBm')
							: null;
						var rateTxt = (c.rx != null || c.tx != null)
							? ('↓ ' + core.rate(c.rx || 0) + ' · ↑ ' + core.rate(c.tx || 0))
							: (c.rx_rate ? (Math.round(c.rx_rate) + ' Mbps PHY') : '');
						var blkBadge = c.blocked ? el('span', 'mf-tp-blk', 'İnternet Kesik') : null;
						clBox.appendChild(add(el('div', 'mf-tp-client-row'), [
							add(el('div', 'mf-tp-client-id'), [
								el('span', 'mf-tp-client-name', c.name || c.mac),
								blkBadge,
								el('span', 'mf-tp-client-ip', c.ip || c.mac)
							]),
							add(el('div', 'mf-tp-client-metrics'), [
								sigBadge,
								rateTxt ? el('span', 'mf-tp-client-rate', rateTxt) : null
							])
						]));
					});
					row.appendChild(clBox);
					main.onclick = function() {
						state.expanded[expKey] = !state.expanded[expKey];
						clBox.style.display = state.expanded[expKey] ? '' : 'none';
						main.firstChild.textContent = state.expanded[expKey] ? '▾' : '▸';
					};
				}
				ssidList.appendChild(row);
			});
			block.appendChild(ssidList);
			return block;
		}

		function renderApTreeNode(ap, allAps, depth) {
			var wrap = el('div', 'mf-tp-ap-wrap');
			var card = el('div', 'mf-tp-ap-card' + (ap.online ? '' : ' is-offline'));

			var editBtn = el('button', 'mf-tp-mini-btn', 'Düzenle');
			editBtn.type = 'button';
			editBtn.onclick = function() { openModal(ap, false); };

			var head = add(el('div', 'mf-tp-ap-head'), [
				add(el('div', 'mf-tp-ap-title-wrap'), [
					el('i', 'mf-tp-dot ' + (ap.online ? 'is-up' : 'is-down')),
					el('strong', 'mf-tp-ap-name', ap.name || ap.hostname || ap.ip),
					el('span', 'mf-tp-pill is-link', linkLabel(ap.link_type)),
					el('span', 'mf-tp-ap-ip', ap.ip)
				]),
				add(el('div', 'mf-tp-ap-right'), [
					ap.online ? el('span', 'mf-tp-muted', (ap.client_count || 0) + ' istemci · ' + formatUptime(ap.uptime)) : el('span', 'mf-tp-err-txt', ap.error || 'Çevrimdışı'),
					editBtn
				])
			]);
			card.appendChild(head);

			if (ap.online && (ap.radios || []).length) {
				var body = el('div', 'mf-tp-ap-body');
				ap.radios.forEach(function(r, idx) {
					body.appendChild(renderRadioBlock(r, ap.ip + '|' + idx));
				});
				card.appendChild(body);
			} else if (ap.online) {
				card.appendChild(el('div', 'mf-tp-empty-sub', 'Etkin Wi-Fi radyosu bulunamadı'));
			}

			wrap.appendChild(card);

			// Render daisy-chained child APs (e.g. 192.168.1.2 -> 192.168.1.5)
			if (depth < 4) {
				var children = allAps.filter(function(child) { return child.parent === ap.ip; });
				if (children.length) {
					var subBranch = el('div', 'mf-tp-sub-branch');
					children.forEach(function(ch) {
						subBranch.appendChild(renderApTreeNode(ch, allAps, depth + 1));
					});
					wrap.appendChild(subBranch);
				}
			}
			return wrap;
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

			// 1. Left column: WANs
			var wanCol = el('div', 'mf-tp-col-wan');
			var wans = d.wans || [];
			if (!wans.length) {
				wanCol.appendChild(add(el('div', 'mf-tp-node-card'), [
					el('span', 'mf-tp-node-k', 'DIŞ AĞ'),
					el('strong', 'mf-tp-node-v', 'WAN Yok')
				]));
			} else {
				wans.forEach(function(w) {
					var speedTxt = (w.rx != null || w.tx != null)
						? ('↓ ' + core.rate(w.rx || 0) + '  ↑ ' + core.rate(w.tx || 0))
						: (w.proto ? String(w.proto).toUpperCase() : '');
					wanCol.appendChild(add(el('div', 'mf-tp-node-card' + (w.up ? '' : ' is-offline')), [
						add(el('div', 'mf-tp-node-top'), [
							el('i', 'mf-tp-dot ' + (w.up ? 'is-up' : 'is-down')),
							el('span', 'mf-tp-node-k', w.label || w.name)
						]),
						el('strong', 'mf-tp-node-v', w.ip || (w.up ? 'Bağlı' : 'Çevrimdışı')),
						speedTxt ? el('span', 'mf-tp-node-sub', speedTxt) : null
					]));
				});
			}

			// 2. Middle column: Gateway node
			var gw = d.gateway || {};
			var totalApClients = 0;
			(d.aps || []).forEach(function(a) { totalApClients += (a.client_count || 0); });
			var totalWired = (d.wired_clients || []).length;
			var gwCard = add(el('div', 'mf-tp-node-card is-gateway'), [
				el('span', 'mf-tp-node-k', 'ANA YÖNLENDİRİCİ'),
				el('strong', 'mf-tp-node-v', gw.hostname || 'OpenWrt'),
				el('span', 'mf-tp-node-sub', (gw.ip || '192.168.1.1') + ' · ' + formatUptime(gw.uptime)),
				el('span', 'mf-tp-node-sub', (d.aps || []).length + ' AP · ' + (totalApClients + totalWired) + ' cihaz')
			]);

			// 3. Right column: Branch tree (Gateway Wi-Fi + APs + Wired)
			var branchCol = el('div', 'mf-tp-col-branches');

			// Gateway local radios (if any)
			(gw.radios || []).forEach(function(r, idx) {
				branchCol.appendChild(renderRadioBlock(r, 'gw|' + idx));
			});

			// Root APs (parent === 'gateway' or parent not found)
			var aps = d.aps || [];
			var apIpSet = {};
			aps.forEach(function(a) { apIpSet[a.ip] = true; });
			var rootAps = aps.filter(function(a) { return !a.parent || a.parent === 'gateway' || !apIpSet[a.parent]; });
			rootAps.forEach(function(ap) {
				branchCol.appendChild(renderApTreeNode(ap, aps, 0));
			});

			if (!aps.length) {
				var emptyApBtn = el('button', 'mf-tp-btn mf-tp-btn-sm mf-tp-btn-primary', 'AP Tara ve Ekle');
				emptyApBtn.type = 'button';
				emptyApBtn.onclick = function() { openModal(null, true); };
				branchCol.appendChild(add(el('div', 'mf-tp-ap-prompt'), [
					add(el('div', ''), [
						el('strong', '', 'Henüz Access Point eklenmedi'),
						el('div', 'mf-tp-muted', 'Ağdaki OpenWrt AP cihazlarını otomatik tarayıp SSID ve istemci dağılımını görebilirsiniz.')
					]),
					emptyApBtn
				]));
			}

			// Wired / Direct LAN Clients group
			var wired = d.wired_clients || [];
			var wiredOpen = state.expanded['__wired__'] !== false; // default expanded
			var wiredBlock = el('div', 'mf-tp-group');
			var wiredHead = add(el('div', 'mf-tp-group-head is-clickable'), [
				el('span', 'mf-tp-band is-wired', 'KABLOLU / LAN'),
				el('span', 'mf-tp-group-meta', gw.lan_dev || 'br-lan'),
				el('span', 'mf-tp-group-cnt', wired.length + ' cihaz ' + (wiredOpen ? '▾' : '▸'))
			]);
			var wiredList = el('div', 'mf-tp-clients');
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
					wiredList.appendChild(add(el('div', 'mf-tp-client-row'), [
						add(el('div', 'mf-tp-client-id'), [
							el('span', 'mf-tp-client-name', c.name || c.mac),
							relBadge,
							blkBadge,
							el('span', 'mf-tp-client-ip', c.ip || c.mac)
						]),
						add(el('div', 'mf-tp-client-metrics'), [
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
			};
			add(wiredBlock, [wiredHead, wiredList]);
			branchCol.appendChild(wiredBlock);

			var tree = add(el('div', 'mf-tp-tree'), [
				wanCol,
				el('div', 'mf-tp-connector'),
				gwCard,
				el('div', 'mf-tp-connector'),
				branchCol
			]);
			canvas.replaceChildren(tree);
		}

		async function refreshData() {
			if (state.busy) return;
			state.busy = true;
			refreshBtn.disabled = true;
			refreshBtn.textContent = 'Yenileniyor…';
			try {
				var res = await callTopology();
				renderTopology(res);
			} catch (e) {
				statusNote.textContent = 'Yenileme hatası: ' + (e.message || e);
				statusNote.style.display = '';
			} finally {
				state.busy = false;
				refreshBtn.disabled = false;
				refreshBtn.textContent = 'Yenile';
			}
		}

		scanBtn.onclick = function() { openModal(null, true); };
		addBtn.onclick = function() { openModal(null, false); };
		refreshBtn.onclick = refreshData;

		renderTopology(initialData);

		// Auto-refresh every 15s while tab is visible
		state.timer = setInterval(function() {
			if (!document.hidden && modalBackdrop.style.display === 'none')
				refreshData();
		}, 15000);

		return root;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
