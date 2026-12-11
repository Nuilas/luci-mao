# luci-mao (MaoFan Türkçe & Güvenli Sürüm)

OpenWrt `23.05` / `24.10` / `25.12+` (`ucode` tabanlı LuCI) için sadeleştirilmiş, tamamen Türkçeleştirilmiş ve dış ağ risklerinden arındırılmış modern LuCI teması ve sistem/ağ panosu.

> Bu proje, Apache-2.0 lisanslı [`huladabang/luci-theme-maofan`](https://github.com/huladabang/luci-theme-maofan) deposunun Türkçeleştirilmiş ve güvenlik sertleştirmesi uygulanmış türevidir.

## Yapılan Güvenlik İyileştirmeleri

- **Üçüncü parti proxy mirror'lar kaldırıldı:** `ghfast.top` ve `gh-proxy.com` proxy'leri tamamen çıkarıldı. Güncellemeler yalnızca doğrudan `github.com/Nuilas/luci-mao` üzerinden yapılır.
- **Zorunlu SHA-256 doğrulaması:** Hem `install.sh` hem de Web UI yükselticisi (`maofan-upgrade.sh`) `SHA256SUMS.txt` doğrulaması olmadan paket kurmaz.
- **Harici sürüm/komut sunucusu kaldırıldı:** `mao.fan` sürüm JSON kaynağı ve uzaktan gelen `install_cmd` alanı kaldırıldı; sürüm denetimi yalnızca `api.github.com/repos/Nuilas/luci-mao/releases/latest` üzerinden salt okunur yapılır.
- **Arka plan STUN ve Çin DNS sorguları kaldırıldı:** `auto_nat` varsayılan olarak `0` (kapalı) gelir; `stun6.gou.fan`, `stun.miwifi.com`, `223.5.5.5`, `119.29.29.29` ve `1.12.12.12` adresleri tamamen çıkarılmıştır. NAT testi yalnızca kullanıcı **Test Et** düğmesine bastığında sistem DNS'i ve yapılandırılmış STUN sunucusu (`stun.stunprotocol.org`) ile çalışır.
- **Harici duvar kağıdı çekimi kaldırıldı:** `cn.bing.com` bağlantısı kaldırılmıştır; varsayılan arka plan sıfır ağ istekli yerel CSS gradyanıdır (isteğe bağlı olarak `/www/luci-static/maofan/background/` altından yerel görseller kullanılabilir).

## Özellikler

- Gerçek zamanlı WAN/LAN indirme-yükleme hızları, 15 dakikalık canlı grafik, saatlik (bugün) ve 7 günlük trafik istatistikleri
- Tekli/çoklu WAN ve yan yönlendirici (bypass) otomatik algılama
- Fiziksel Ethernet ve USB port durumu şeridi
- Bağlı/çevrimdışı istemci listesi, cihaz özelleştirme, statik IP atama, canlı `conntrack` bağlantı izleyici ve cihaz bazlı **İnterneti Kes / Aç** (yerel ağ erişimini koruyarak yalnızca WAN çıkışını `nftables` ile kesme — MAC veya `relayd` uyumlu IPv4 modu)
- CPU, bellek, depolama, sıcaklık, akış hızlandırma (`hw`/`sfe`/`sw`) ve TCP tıkanıklık kontrolü göstergeleri
- Açık / koyu tema modu, daraltılabilir kenar çubuğu veya üst gezinme çubuğu düzeni

## Kurulum

Yönlendiricinizde (`root` SSH ile):

```sh
curl -fsSL https://raw.githubusercontent.com/Nuilas/luci-mao/main/install.sh | sh
```

Seçenekler:

- Belirli sürüm kurulumu: `sh install.sh --version 1.3.0`
- Temayı otomatik etkinleştirmeden kurma: `sh install.sh --no-enable`
- Kaldırma ve önceki temaya dönme: `sh install.sh --uninstall`

## Lisans

Apache License 2.0 — ayrıntılar için [LICENSE](LICENSE) ve [NOTICE](NOTICE) dosyalarına bakın.
