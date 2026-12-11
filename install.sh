#!/bin/sh
# MaoFan Türkçe OpenWrt / ImmortalWrt kurulum, güncelleme ve kaldırma betiği
# OpenWrt / ImmortalWrt 23.05 / 24.10 (opkg) ve 25.12+ (apk) ile uyumludur.
# Proje sayfası: https://github.com/Nuilas/luci-mao

set -eu

REPO="Nuilas/luci-mao"
DEFAULT_VER="1.6.1"
DEFAULT_REL="r1"
API_URL="https://api.github.com/repos/${REPO}/releases/latest"
MANIFEST_FILE="/etc/maofan/installed-files.list"

ACTION="install"
REQ_VER=""
AUTO_ENABLE=1
TMP_DIR=""

log()  { printf '[MaoFan] %s\n' "$*"; }
warn() { printf '[MaoFan] Uyarı: %s\n' "$*" >&2; }
die()  { printf '[MaoFan] Hata: %s\n' "$*" >&2; exit 1; }

cleanup() {
	[ -n "${TMP_DIR:-}" ] && [ -d "$TMP_DIR" ] && rm -rf "$TMP_DIR"
}
trap cleanup EXIT INT TERM

usage() {
	cat <<'EOF'
MaoFan Türkçe OpenWrt Tema ve Pano Kurulum Betiği

Kullanım:
  sh install.sh [seçenekler]

Seçenekler:
  --version <sürüm>  Belirli bir sürümü kur (örn. 1.2.0; varsayılan: GitHub son sürüm)
  --no-enable        Yalnızca kur/güncelle, etkin LuCI temasını değiştirme
  --uninstall        MaoFan paketlerini kaldır ve varsayılan temayı geri yükle
  -h, --help         Bu yardım metnini göster
EOF
}

while [ "$#" -gt 0 ]; do
	case "$1" in
		--version)
			[ "$#" -ge 2 ] || die "--version için sürüm parametresi gerekli"
			REQ_VER="$2"
			shift 2
			;;
		--no-enable)
			AUTO_ENABLE=0
			shift
			;;
		--uninstall)
			ACTION="uninstall"
			shift
			;;
		-h|--help)
			usage
			exit 0
			;;
		*)
			die "Bilinmeyen parametre: $1 (yardım için --help)"
			;;
	esac
done

[ "$(id -u)" -eq 0 ] || die "Bu betiği OpenWrt yönlendiricide root yetkisiyle çalıştırın"
[ -f /etc/openwrt_release ] || [ -d /usr/lib/lua/luci ] || [ -d /usr/share/ucode/luci ] || \
	die "OpenWrt / ImmortalWrt ortamı algılanamadı"

FETCH_TOOL=""
if command -v curl >/dev/null 2>&1; then
	FETCH_TOOL="curl"
elif command -v uclient-fetch >/dev/null 2>&1; then
	FETCH_TOOL="uclient-fetch"
elif command -v wget >/dev/null 2>&1; then
	FETCH_TOOL="wget"
fi

fetch_to_file() {
	url="$1"
	dest="$2"
	timeout="${3:-25}"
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

PKG_MGR=""
if command -v apk >/dev/null 2>&1 && [ -s /lib/apk/db/installed ]; then
	PKG_MGR="apk"
elif command -v opkg >/dev/null 2>&1 && [ -s /usr/lib/opkg/status ]; then
	PKG_MGR="opkg"
elif command -v apk >/dev/null 2>&1; then
	PKG_MGR="apk"
elif command -v opkg >/dev/null 2>&1; then
	PKG_MGR="opkg"
else
	PKG_MGR="unpack"
fi

do_uninstall() {
	log "MaoFan tema ve panosu kaldırılıyor..."
	if command -v uci >/dev/null 2>&1; then
		cur_theme="$(uci -q get luci.main.mediaurlbase || true)"
		if [ "$cur_theme" = "/luci-static/maofan" ]; then
			if [ -d /www/luci-static/argon ]; then
				uci set luci.main.mediaurlbase='/luci-static/argon'
				log "Tema Argon olarak geri alındı"
			else
				uci set luci.main.mediaurlbase='/luci-static/bootstrap'
				log "Tema Bootstrap olarak geri alındı"
			fi
		fi
		uci -q delete luci.themes.Maofan || true
		uci commit luci >/dev/null 2>&1 || true
	fi

	[ -x /etc/init.d/maofan-collector ] && /etc/init.d/maofan-collector stop >/dev/null 2>&1 || true
	[ -x /etc/init.d/maofan-collector ] && /etc/init.d/maofan-collector disable >/dev/null 2>&1 || true
	/usr/sbin/nft delete table inet maofan_block >/dev/null 2>&1 || true

	if command -v opkg >/dev/null 2>&1; then
		opkg remove luci-theme-maofan luci-app-maofan maofan-data >/dev/null 2>&1 || true
	fi

	if [ -f "$MANIFEST_FILE" ]; then
		while IFS= read -r fpath; do
			[ -n "$fpath" ] || continue
			case "$fpath" in
				/etc/config/maofan) continue ;;
			esac
			rm -f "$fpath" 2>/dev/null || true
		done < "$MANIFEST_FILE"
		rm -f "$MANIFEST_FILE"
	fi

	rm -rf /usr/libexec/maofan-stun /tmp/maofan-history.json /tmp/maofan-history.json.new /tmp/maofan-nat.json /tmp/maofan-wallpapers.json /tmp/luci-indexcache* /tmp/luci-modulecache
	[ -x /etc/init.d/rpcd ] && /etc/init.d/rpcd reload >/dev/null 2>&1 || true
	log "Kaldırma tamamlandı (/etc/config/maofan ve ağ ayarları korundu)."
	exit 0
}

[ "$ACTION" = "uninstall" ] && do_uninstall

[ -n "$FETCH_TOOL" ] || die "curl / uclient-fetch / wget bulunamadı"
command -v sha256sum >/dev/null 2>&1 || die "sha256sum bulunamadı; bütünlük doğrulaması olmadan kurulum yapılmaz"

if [ ! -d /usr/share/ucode/luci/template ]; then
	die "Bu yazılımda eski Lua LuCI (/usr/share/ucode/luci/template yok) tespit edildi. MaoFan yalnızca ucode LuCI (OpenWrt 23.05 / 24.10 / 25.12+) destekler."
fi

avail_kb="$(df -k /overlay 2>/dev/null | awk 'NR==2 {print $4}')"
if [ -z "$avail_kb" ]; then
	avail_kb="$(df -k / 2>/dev/null | awk 'NR==2 {print $4}')"
fi
if [ -n "$avail_kb" ] && [ "$avail_kb" -lt 300 ] 2>/dev/null; then
	die "Yeterli disk alanı yok (mevcut yaklaşık ${avail_kb} KB, en az 300 KB gerekli)"
fi

detect_latest_version() {
	raw="$(fetch_text "$API_URL" 8 || true)"
	ver="$(printf '%s' "$raw" | sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"v\{0,1\}\([0-9][0-9.]*\)".*/\1/p' | head -n 1)"
	if [ -n "$ver" ]; then
		printf '%s\n' "$ver"
		return 0
	fi
	printf '%s\n' "$DEFAULT_VER"
}

if [ -n "$REQ_VER" ]; then
	VERSION="$(printf '%s' "$REQ_VER" | sed 's/^[vV]//')"
else
	log "GitHub üzerinden son sürüm kontrol ediliyor..."
	VERSION="$(detect_latest_version)"
fi

case "$VERSION" in
	*-r*)
		PKG_VER="$VERSION"
		TAG_VER="v$(printf '%s' "$VERSION" | sed 's/-r[0-9]*$//')"
		;;
	*)
		PKG_VER="${VERSION}-${DEFAULT_REL}"
		TAG_VER="v${VERSION}"
		;;
esac

log "MaoFan ${PKG_VER} kuruluyor (paket yöneticisi: ${PKG_MGR}, araç: ${FETCH_TOOL}, kaynak: GitHub)"

TMP_DIR="$(mktemp -d /tmp/maofan-install.XXXXXX)"
BASE_URL="https://github.com/${REPO}/releases/download/${TAG_VER}"

download_asset() {
	fname="$1"
	dest="$TMP_DIR/$fname"
	raw_url="${BASE_URL}/${fname}"
	fetch_to_file "$raw_url" "$dest" 30 && [ -s "$dest" ]
}

PKG1="maofan-data_${PKG_VER}_all.ipk"
PKG2="luci-app-maofan_${PKG_VER}_all.ipk"
PKG3="luci-theme-maofan_${PKG_VER}_all.ipk"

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

STUN_ARCH="$(detect_stun_arch)"
STUN_ASSET=""
if [ -n "$STUN_ARCH" ]; then
	STUN_ASSET="maofan-stun-${STUN_ARCH}"
fi

log "SHA256SUMS.txt indiriliyor..."
download_asset "SHA256SUMS.txt" || die "GitHub'dan SHA256SUMS.txt indirilemedi"

for f in "$PKG1" "$PKG2" "$PKG3"; do
	log "${f} indiriliyor..."
	download_asset "$f" || die "${f} indirilemedi"
done

STUN_DOWNLOADED=0
if [ -n "$STUN_ASSET" ]; then
	log "STUN aracı indiriliyor: ${STUN_ASSET}..."
	if download_asset "$STUN_ASSET"; then
		STUN_DOWNLOADED=1
	else
		warn "${STUN_ASSET} indirilemedi, varsa ucode-mod-socket yedeği kullanılacak"
	fi
fi

log "Paket SHA-256 doğrulaması yapılıyor..."
: > "$TMP_DIR/verify.sums"
matched_pkgs=0
for f in "$PKG1" "$PKG2" "$PKG3"; do
	line="$(grep "  ${f}\$" "$TMP_DIR/SHA256SUMS.txt" | head -n 1 || true)"
	[ -n "$line" ] || die "SHA256SUMS.txt içinde ${f} kaydı eksik"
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
[ "$matched_pkgs" -eq 3 ] || die "SHA256 doğrulama listesi eksik"
(cd "$TMP_DIR" && sha256sum -c verify.sums >/dev/null 2>&1) || \
	die "Paket SHA-256 doğrulaması başarısız, kurulum durduruldu"

MISSING_DEPS=""
check_runtime_deps() {
	MISSING_DEPS=""
	if ! command -v ucode >/dev/null 2>&1; then
		MISSING_DEPS="ucode ucode-mod-fs ucode-mod-ubus ucode-mod-uci"
	else
		ucode -e "require('fs')" >/dev/null 2>&1 || MISSING_DEPS="$MISSING_DEPS ucode-mod-fs"
		ucode -e "require('ubus')" >/dev/null 2>&1 || MISSING_DEPS="$MISSING_DEPS ucode-mod-ubus"
		ucode -e "require('uci')" >/dev/null 2>&1 || MISSING_DEPS="$MISSING_DEPS ucode-mod-uci"
	fi
	if ! command -v rpcd >/dev/null 2>&1 && [ ! -x /sbin/rpcd ] && [ ! -x /etc/init.d/rpcd ]; then
		MISSING_DEPS="$MISSING_DEPS rpcd"
	fi
	MISSING_DEPS="$(printf '%s' "$MISSING_DEPS" | sed 's/^ *//')"
}

ensure_deps() {
	check_runtime_deps

	if [ -f /usr/lib/ucode/socket.so ] && ! ucode -e "require('socket')" >/dev/null 2>&1; then
		warn "Uyumsuz eski ucode-mod-socket temizleniyor..."
		if [ "$PKG_MGR" = "apk" ]; then
			apk del ucode-mod-socket >/dev/null 2>&1 || true
		elif [ "$PKG_MGR" = "opkg" ]; then
			opkg remove ucode-mod-socket >/dev/null 2>&1 || true
		fi
	fi

	[ -z "$MISSING_DEPS" ] && return 0

	case "$PKG_MGR" in
		opkg)
			opkg update >/dev/null 2>&1 || warn "opkg update başarısız, doğrudan kurulum deneniyor"
			log "Eksik bağımlılıklar opkg ile kuruluyor: ${MISSING_DEPS}..."
			# shellcheck disable=SC2086
			opkg install $MISSING_DEPS || die "Bağımlılık kurulumu başarısız: ${MISSING_DEPS}"
			;;
		apk)
			apk update >/dev/null 2>&1 || warn "apk update başarısız, doğrudan kurulum deneniyor"
			log "Eksik bağımlılıklar apk ile kuruluyor: ${MISSING_DEPS}..."
			# shellcheck disable=SC2086
			apk add $MISSING_DEPS || die "Bağımlılık kurulumu başarısız: ${MISSING_DEPS}"
			;;
		*)
			die "Eksik çalışma bileşenleri: ${MISSING_DEPS}"
			;;
	esac
}

install_stun_bin() {
	[ "$STUN_DOWNLOADED" -eq 1 ] || return 0
	chmod 0755 "$TMP_DIR/$STUN_ASSET" 2>/dev/null || return 0
	if "$TMP_DIR/$STUN_ASSET" -V >/dev/null 2>&1; then
		mkdir -p /usr/libexec
		cp -f "$TMP_DIR/$STUN_ASSET" /usr/libexec/maofan-stun.new
		chmod 0755 /usr/libexec/maofan-stun.new
		mv -f /usr/libexec/maofan-stun.new /usr/libexec/maofan-stun
		log "Dahili STUN aracı kuruldu (/usr/libexec/maofan-stun, ${STUN_ARCH})"
	else
		warn "${STUN_ASSET} CPU mimarisi ile uyumlu değil, atlandı"
	fi
}

install_via_unpack() {
	log "Uyumlu paket açma modu ile kuruluyor (${PKG_MGR})..."
	mkdir -p /etc/maofan "$TMP_DIR/unpack"
	had_cfg=0
	[ -f /etc/config/maofan ] && had_cfg=1
	[ "$had_cfg" -eq 1 ] && cp -p /etc/config/maofan "$TMP_DIR/maofan.cfg.bak"

	: > "$TMP_DIR/manifest.raw"
	for pkgfile in "$PKG1" "$PKG2" "$PKG3"; do
		pdir="$TMP_DIR/unpack/${pkgfile%.ipk}"
		mkdir -p "$pdir"
		tar -xzf "$TMP_DIR/$pkgfile" -C "$pdir" || die "${pkgfile} açılamadı"
		[ -f "$pdir/data.tar.gz" ] || die "${pkgfile} içinde data.tar.gz eksik"
		tar -tzf "$pdir/data.tar.gz" | sed -n 's:^\./:/:p' >> "$TMP_DIR/manifest.raw" || true
		tar -xzf "$pdir/data.tar.gz" -C / || die "${pkgfile} çıkarılamadı"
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

	[ -x /etc/uci-defaults/30-luci-theme-maofan ] && /etc/uci-defaults/30-luci-theme-maofan || true
	[ -x /etc/init.d/maofan-collector ] && /etc/init.d/maofan-collector enable >/dev/null 2>&1 || true
	[ -x /etc/init.d/maofan-collector ] && /etc/init.d/maofan-collector restart >/dev/null 2>&1 || true
	[ -f /lib/apk/db/installed ] && touch /lib/apk/db/installed 2>/dev/null || true
	[ -f /usr/lib/opkg/status ] && touch /usr/lib/opkg/status 2>/dev/null || true
}

install_via_opkg() {
	log "opkg ile paketler kuruluyor..."
	if opkg install "$TMP_DIR/$PKG1" "$TMP_DIR/$PKG2" "$TMP_DIR/$PKG3"; then
		return 0
	fi
	warn "Standart opkg kurulumu başarısız, --nodeps deneniyor..."
	if opkg install --nodeps "$TMP_DIR/$PKG1" "$TMP_DIR/$PKG2" "$TMP_DIR/$PKG3"; then
		return 0
	fi
	warn "opkg --nodeps başarısız, uyumlu açma moduna geçiliyor..."
	install_via_unpack
}

ensure_deps
if [ "$PKG_MGR" = "opkg" ]; then
	install_via_opkg
else
	install_via_unpack
fi
install_stun_bin

rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache
if [ -x /etc/init.d/rpcd ]; then
	/etc/init.d/rpcd reload >/dev/null 2>&1 || true
	if command -v ubus >/dev/null 2>&1 && ! ubus list maofan >/dev/null 2>&1; then
		/etc/init.d/rpcd restart >/dev/null 2>&1 || true
	fi
fi

if [ "$AUTO_ENABLE" -eq 1 ] && command -v uci >/dev/null 2>&1; then
	uci set luci.themes.Maofan='/luci-static/maofan'
	uci set luci.main.mediaurlbase='/luci-static/maofan'
	uci commit luci
	log "MaoFan teması etkinleştirildi"
fi

rm -f /tmp/maofan-nat.json

if ! command -v nlbw >/dev/null 2>&1; then
	if [ -r /proc/net/nf_conntrack ]; then
		log "nlbwmon yok; yerleşik conntrack hafif trafik sayımı etkinleştirildi"
	elif [ "$PKG_MGR" = "apk" ]; then
		warn "nlbwmon veya conntrack bulunamadı (isteğe bağlı: apk add nlbwmon luci-app-nlbwmon)"
	else
		warn "nlbwmon veya conntrack bulunamadı (isteğe bağlı: opkg install nlbwmon luci-app-nlbwmon)"
	fi
fi

lan_ip="$(uci -q get network.lan.ipaddr 2>/dev/null | awk '{print $1}' | cut -d/ -f1 || true)"
log "=============================================="
log "MaoFan ${PKG_VER} kurulumu tamamlandı!"
if [ -n "$lan_ip" ]; then
	log "LuCI arayüzünü açın veya yenileyin: http://${lan_ip}/"
else
	log "Yönlendiricinizin LuCI arayüzünü yenileyin"
fi
log "=============================================="
