#!/bin/sh
# MaoFan Web UI detached online upgrader (Direct GitHub Releases + Mandatory SHA-256)
set -eu
trap '' HUP

REPO="Nuilas/luci-mao"
API_URL="https://api.github.com/repos/${REPO}/releases/latest"
DEFAULT_REL="r1"
MANIFEST_FILE="/etc/maofan/installed-files.list"
LOCK_DIR="/tmp/maofan-upgrade.lock"
STATE_FILE="/tmp/maofan-upgrade.json"
STATE_TMP="/tmp/maofan-upgrade.json.new"
LOG_FILE="/tmp/maofan-upgrade.log"

REQ_VER=""
TMP_DIR=""
TARGET_VER=""

while [ "$#" -gt 0 ]; do
	case "$1" in
		--mirror|--direct)
			shift
			;;
		--target)
			[ "$#" -ge 2 ] || exit 2
			REQ_VER="$2"
			shift 2
			;;
		*)
			shift
			;;
	esac
done

json_esc() {
	printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr '\r\n\t' '   '
}

log_line() {
	ts="$(date '+%H:%M:%S' 2>/dev/null || echo '--:--:--')"
	printf '[%s] %s\n' "$ts" "$*" >> "$LOG_FILE"
}

write_state() {
	st="$1"
	step="$2"
	pct="$3"
	msg="$4"
	ver="${5:-$TARGET_VER}"
	now_s="$(date +%s 2>/dev/null || echo 0)"
	esc_msg="$(json_esc "$msg")"
	esc_ver="$(json_esc "$ver")"
	printf '{"state":"%s","step":%s,"total":5,"percent":%s,"version":"%s","message":"%s","pid":%s,"updated":%s}\n' \
		"$st" "$step" "$pct" "$esc_ver" "$esc_msg" "$$" "$now_s" > "$STATE_TMP"
	mv -f "$STATE_TMP" "$STATE_FILE"
}

fail() {
	msg="$*"
	log_line "Hata: ${msg}"
	write_state "error" 0 0 "$msg" "$TARGET_VER"
	exit 1
}

cleanup() {
	[ -n "${TMP_DIR:-}" ] && [ -d "$TMP_DIR" ] && rm -rf "$TMP_DIR"
	if [ -f "${LOCK_DIR}/pid" ] && [ "$(cat "${LOCK_DIR}/pid" 2>/dev/null || true)" = "$$" ]; then
		rm -rf "$LOCK_DIR"
	fi
}
trap cleanup EXIT INT TERM

if ! mkdir "$LOCK_DIR" 2>/dev/null; then
	old_pid="$(cat "${LOCK_DIR}/pid" 2>/dev/null || true)"
	if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
		exit 0
	fi
	rm -rf "$LOCK_DIR"
	mkdir "$LOCK_DIR" 2>/dev/null || exit 0
fi
printf '%s\n' "$$" > "${LOCK_DIR}/pid"

: > "$LOG_FILE"
log_line "MaoFan GitHub güncellemesi başlatıldı (PID $$)"
write_state "running" 1 10 "Ortam ve disk alanı kontrol ediliyor…" ""

FETCH_TOOL=""
if command -v curl >/dev/null 2>&1; then
	FETCH_TOOL="curl"
elif command -v uclient-fetch >/dev/null 2>&1; then
	FETCH_TOOL="uclient-fetch"
elif command -v wget >/dev/null 2>&1; then
	FETCH_TOOL="wget"
fi
[ -n "$FETCH_TOOL" ] || fail "curl / uclient-fetch / wget bulunamadı"
command -v sha256sum >/dev/null 2>&1 || fail "sha256sum bulunamadı; güvenli doğrulama olmadan güncelleme yapılamaz"

avail_kb="$(df -k /overlay 2>/dev/null | awk 'NR==2 {print $4}')"
[ -n "$avail_kb" ] || avail_kb="$(df -k / 2>/dev/null | awk 'NR==2 {print $4}')"
if [ -n "$avail_kb" ] && [ "$avail_kb" -lt 400 ] 2>/dev/null; then
	fail "Yeterli flash alanı yok (mevcut ${avail_kb} KB, en az 400 KB gerekli)"
fi

tmp_kb="$(df -k /tmp 2>/dev/null | awk 'NR==2 {print $4}')"
if [ -n "$tmp_kb" ] && [ "$tmp_kb" -lt 1024 ] 2>/dev/null; then
	fail "/tmp dizininde yeterli alan yok (mevcut ${tmp_kb} KB, en az 1024 KB gerekli)"
fi

if command -v opkg >/dev/null 2>&1; then
	PKG_MGR="opkg"
elif command -v apk >/dev/null 2>&1; then
	PKG_MGR="apk"
else
	PKG_MGR="unpack"
fi
log_line "Ortam doğrulandı (paket yöneticisi: ${PKG_MGR}, indirme aracı: ${FETCH_TOOL}, kaynak: GitHub doğrudan)"

fetch_to_file() {
	url="$1"
	dest="$2"
	timeout="${3:-30}"
	case "$FETCH_TOOL" in
		curl)
			curl -fsSL --connect-timeout 8 --max-time "$timeout" -o "$dest" "$url" >/dev/null 2>&1
			;;
		uclient-fetch)
			uclient-fetch -q -T "$timeout" -O "$dest" "$url" >/dev/null 2>&1
			;;
		wget)
			wget -q -T "$timeout" -O "$dest" "$url" >/dev/null 2>&1
			;;
		*)
			return 1
			;;
	esac
}

fetch_text() {
	url="$1"
	timeout="${2:-8}"
	case "$FETCH_TOOL" in
		curl)
			curl -fsSL --connect-timeout 5 --max-time "$timeout" "$url" 2>/dev/null
			;;
		uclient-fetch)
			uclient-fetch -q -T "$timeout" -O - "$url" 2>/dev/null
			;;
		wget)
			wget -q -T "$timeout" -O - "$url" 2>/dev/null
			;;
		*)
			return 1
			;;
	esac
}

write_state "running" 2 22 "GitHub üzerinden son sürüm kontrol ediliyor…" ""
if [ -n "$REQ_VER" ]; then
	clean_req="$(printf '%s' "$REQ_VER" | sed 's/^[vV]//')"
	if printf '%s' "$clean_req" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; then
		TARGET_VER="$clean_req"
	else
		fail "Hedef sürüm biçimi geçersiz"
	fi
else
	raw_api="$(fetch_text "$API_URL" 8 || true)"
	TARGET_VER="$(printf '%s' "$raw_api" | sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"v\{0,1\}\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)".*/\1/p' | head -n 1)"
fi

if ! printf '%s' "$TARGET_VER" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; then
	fail "GitHub üzerinden son sürüm alınamadı, internet bağlantısını kontrol edin"
fi

PKG_VER="${TARGET_VER}-${DEFAULT_REL}"
TAG_VER="v${TARGET_VER}"
PKG1="maofan-data_${PKG_VER}_all.ipk"
PKG2="luci-app-maofan_${PKG_VER}_all.ipk"
PKG3="luci-theme-maofan_${PKG_VER}_all.ipk"
BASE_URL="https://github.com/${REPO}/releases/download/${TAG_VER}"

log_line "Hedef sürüm: ${TAG_VER} (${PKG_VER})"
write_state "running" 3 35 "${TAG_VER} paketleri GitHub'dan indiriliyor…" "$TARGET_VER"

TMP_DIR="$(mktemp -d /tmp/maofan-upgrade-work.XXXXXX)"

download_asset() {
	fname="$1"
	dest="$TMP_DIR/$fname"
	raw_url="${BASE_URL}/${fname}"
	fetch_to_file "$raw_url" "$dest" 30 && [ -s "$dest" ]
}

detect_stun_arch() {
	m="$(uname -m 2>/dev/null || true)"
	darch="$(sed -n "s/^DISTRIB_ARCH=['\"]*\\([^'\"]*\\)['\"]*/\\1/p" /etc/openwrt_release 2>/dev/null | head -n 1 || true)"
	case "$m" in
		aarch64|arm64) echo "linux-arm64" ;;
		x86_64|amd64)  echo "linux-amd64" ;;
		i386|i686)     echo "linux-386" ;;
		armv7*|armv6*) echo "linux-armv7" ;;
		riscv64)       echo "linux-riscv64" ;;
		mips*)
			case "$darch" in
				mipsel*) echo "linux-mipsel" ;;
				mips_*)  echo "linux-mips" ;;
				*)
					ei="$(dd if=/bin/sh bs=1 skip=5 count=1 2>/dev/null | od -An -tx1 2>/dev/null | tr -d ' \n' || true)"
					if [ "$ei" = "01" ]; then echo "linux-mipsel"; else echo "linux-mips"; fi
					;;
			esac
			;;
		*) echo "" ;;
	esac
}

log_line "SHA256SUMS.txt indiriliyor…"
download_asset "SHA256SUMS.txt" || fail "GitHub'dan SHA256SUMS.txt indirilemedi (${TAG_VER} sürüm dosyaları henüz hazır olmayabilir)"

for f in "$PKG1" "$PKG2" "$PKG3"; do
	log_line "${f} indiriliyor…"
	download_asset "$f" || fail "${f} indirilemedi, ağ bağlantısını kontrol edip tekrar deneyin"
done

STUN_ARCH="$(detect_stun_arch)"
STUN_ASSET=""
STUN_DOWNLOADED=0
if [ -n "$STUN_ARCH" ]; then
	STUN_ASSET="maofan-stun-${STUN_ARCH}"
	log_line "${STUN_ASSET} indiriliyor…"
	if download_asset "$STUN_ASSET"; then
		STUN_DOWNLOADED=1
	else
		log_line "Bilgi: ${STUN_ASSET} indirilemedi, mevcut araç korunuyor"
	fi
fi

write_state "running" 4 62 "Paket SHA-256 bütünlüğü doğrulanıyor…" "$TARGET_VER"
: > "$TMP_DIR/verify.sums"
matched_pkgs=0
for f in "$PKG1" "$PKG2" "$PKG3"; do
	line="$(grep "  ${f}\$" "$TMP_DIR/SHA256SUMS.txt" | head -n 1 || true)"
	[ -n "$line" ] || fail "SHA256SUMS.txt içinde ${f} kaydı bulunamadı, kurulum durduruldu"
	printf '%s\n' "$line" >> "$TMP_DIR/verify.sums"
	matched_pkgs=$((matched_pkgs + 1))
done
if [ "$STUN_DOWNLOADED" -eq 1 ]; then
	sline="$(grep "  ${STUN_ASSET}\$" "$TMP_DIR/SHA256SUMS.txt" | head -n 1 || true)"
	if [ -n "$sline" ]; then
		printf '%s\n' "$sline" >> "$TMP_DIR/verify.sums"
	else
		STUN_DOWNLOADED=0
	fi
fi
[ "$matched_pkgs" -eq 3 ] || fail "SHA256 doğrulama listesi eksik"
(cd "$TMP_DIR" && sha256sum -c verify.sums >> "$LOG_FILE" 2>&1) || fail "SHA-256 doğrulaması başarısız, sistem dosyaları değiştirilmedi"
log_line "SHA-256 doğrulaması başarılı"

write_state "running" 5 80 "${TAG_VER} paketleri kuruluyor ve önbellek temizleniyor…" "$TARGET_VER"

install_via_unpack() {
	log_line "Uyumlu paket açma modu ile kuruluyor (${PKG_MGR})…"
	mkdir -p /etc/maofan "$TMP_DIR/unpack"
	had_cfg=0
	[ -f /etc/config/maofan ] && had_cfg=1
	[ "$had_cfg" -eq 1 ] && cp -p /etc/config/maofan "$TMP_DIR/maofan.cfg.bak"

	: > "$TMP_DIR/manifest.raw"
	for pkgfile in "$PKG1" "$PKG2" "$PKG3"; do
		pdir="$TMP_DIR/unpack/${pkgfile%.ipk}"
		mkdir -p "$pdir"
		tar -xzf "$TMP_DIR/$pkgfile" -C "$pdir" || fail "${pkgfile} açılamadı"
		[ -f "$pdir/data.tar.gz" ] || fail "${pkgfile} içinde data.tar.gz eksik"
		tar -tzf "$pdir/data.tar.gz" | sed -n 's:^\./:/:p' >> "$TMP_DIR/manifest.raw" || true
		tar -xzf "$pdir/data.tar.gz" -C / || fail "${pkgfile} dosyaları çıkarılamadı"
	done

	if [ "$had_cfg" -eq 1 ]; then
		mv -f "$TMP_DIR/maofan.cfg.bak" /etc/config/maofan
	fi

	: > "$TMP_DIR/manifest.new"
	while IFS= read -r fpath; do
		[ -n "$fpath" ] || continue
		if [ -f "$fpath" ] || [ -L "$fpath" ]; then
			printf '%s\n' "$fpath" >> "$TMP_DIR/manifest.new"
		fi
	done < "$TMP_DIR/manifest.raw"
	sort -u "$TMP_DIR/manifest.new" > "$MANIFEST_FILE"

	[ -x /etc/uci-defaults/30-luci-theme-maofan ] && /etc/uci-defaults/30-luci-theme-maofan >/dev/null 2>&1 || true
	[ -f /lib/apk/db/installed ] && touch /lib/apk/db/installed 2>/dev/null || true
	[ -f /usr/lib/opkg/status ] && touch /usr/lib/opkg/status 2>/dev/null || true
}

if [ "$PKG_MGR" = "opkg" ]; then
	log_line "opkg ile paketler kuruluyor…"
	if opkg install "$TMP_DIR/$PKG1" "$TMP_DIR/$PKG2" "$TMP_DIR/$PKG3" >> "$LOG_FILE" 2>&1; then
		log_line "opkg kurulumu tamamlandı"
	elif opkg install --nodeps "$TMP_DIR/$PKG1" "$TMP_DIR/$PKG2" "$TMP_DIR/$PKG3" >> "$LOG_FILE" 2>&1; then
		log_line "opkg --nodeps kurulumu tamamlandı"
	else
		log_line "opkg kurulumu kısıtlandı, uyumlu açma moduna geçiliyor…"
		install_via_unpack
	fi
else
	install_via_unpack
fi

if [ "$STUN_DOWNLOADED" -eq 1 ]; then
	chmod 0755 "$TMP_DIR/$STUN_ASSET" 2>/dev/null || true
	if "$TMP_DIR/$STUN_ASSET" -V >/dev/null 2>&1; then
		mkdir -p /usr/libexec
		cp -f "$TMP_DIR/$STUN_ASSET" /usr/libexec/maofan-stun.new
		chmod 0755 /usr/libexec/maofan-stun.new
		mv -f /usr/libexec/maofan-stun.new /usr/libexec/maofan-stun
		log_line "Dahili STUN aracı güncellendi (${STUN_ARCH})"
	fi
fi

rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache /tmp/maofan-nat.json
[ -f /usr/lib/opkg/status ] && touch /usr/lib/opkg/status 2>/dev/null || true
[ -f /lib/apk/db/installed ] && touch /lib/apk/db/installed 2>/dev/null || true

log_line "MaoFan ${TAG_VER} güncellemesi tamamlandı! Servisler yeniden yükleniyor…"
write_state "done" 5 100 "${TAG_VER} sürümüne güncellendi, sayfa yenileniyor" "$TARGET_VER"

(
	trap '' HUP
	sleep 2
	[ -x /etc/init.d/maofan-collector ] && /etc/init.d/maofan-collector restart >/dev/null 2>&1 || true
	[ -x /etc/init.d/rpcd ] && /etc/init.d/rpcd reload >/dev/null 2>&1 || true
) </dev/null >/dev/null 2>&1 &

exit 0
