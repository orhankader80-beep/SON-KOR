#!/usr/bin/env python3
"""Oyunun Cloudflare kopyasını hazırlar. Ana dosyaları yalnızca okur; ürettiği her şey bu klasördedir."""
import pathlib
import shutil

BURASI = pathlib.Path(__file__).resolve().parent
KOK = BURASI.parent


def degistir(yol, eski, yeni):
    metin = yol.read_text(encoding="utf-8")
    if metin.count(eski) != 1:
        raise SystemExit(f"{yol.name} içinde beklenen satır bulunamadı, hazirla.py güncellenmeli: {eski}")
    yol.write_text(metin.replace(eski, yeni), encoding="utf-8")


hedef = BURASI / "public"
shutil.rmtree(hedef, ignore_errors=True)
shutil.copytree(KOK / "public", hedef)
# Cloudflare oyuncuyu doğru odaya bağlantı adresine bakarak gönderir
degistir(hedef / "js" / "oyun.js", "${location.host}/ws`", "${location.host}/ws?oda=${encodeURIComponent(istek.oda || '')}`")
(hedef / "_headers").write_text("/varlik/*\n  Cache-Control: public, max-age=86400\n/lib/*\n  Cache-Control: public, max-age=86400\n", encoding="utf-8")
for ad in ("oyun.py", "dunya.py", "sunucu.py"):
    shutil.copy2(KOK / "sunucu" / ad, BURASI / "oda" / ad)
print("Cloudflare kopyası hazır.")
