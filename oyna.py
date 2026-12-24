#!/usr/bin/env python3
"""SON KOR başlatıcısı.

  python3 oyna.py              aynı evdeki / aynı Wi-Fi'daki arkadaşlarla
  python3 oyna.py --internet   uzaktaki arkadaşlarla (geçici, herkese açık bir link üretir)
"""
import hashlib
import os
import pathlib
import platform
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser

KOK = pathlib.Path(__file__).resolve().parent
PORT = os.environ.get("PORT", "3099")
SURUM = "2026.12.2"
ADRES = f"https://github.com/cloudflare/cloudflared/releases/download/{SURUM}/cloudflared-linux-amd64"
OZET = "758796d8fdea3c095a6899865e50a7a80b99d12d63a6e0e881ac14dcb1da51c2"


def tunel_araci():
    """Sistemdeki cloudflared'i, yoksa araclar/ içine indirilip özeti doğrulananı döndürür."""
    hazir = shutil.which("cloudflared")
    if hazir:
        return hazir
    yol = KOK / "araclar" / f"cloudflared-{SURUM}"
    if yol.exists() and hashlib.sha256(yol.read_bytes()).hexdigest() == OZET:
        return str(yol)
    if platform.system() != "Linux" or platform.machine() not in ("x86_64", "AMD64"):
        sys.exit("Bu bilgisayar için önce cloudflared kur: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/")
    print("  Tünel aracı indiriliyor (cloudflared, 39 MB, yalnız ilk sefer)…")
    yol.parent.mkdir(exist_ok=True)
    with urllib.request.urlopen(ADRES, timeout=60) as r:
        veri = r.read()
    if hashlib.sha256(veri).hexdigest() != OZET:
        sys.exit("İndirilen dosya beklenen dosya değil, kullanılmadı. Tekrar dene.")
    yol.write_bytes(veri)
    yol.chmod(0o755)
    return str(yol)


def tunel_ac(arac):
    p = subprocess.Popen([arac, "tunnel", "--no-autoupdate", "--url", f"http://localhost:{PORT}"],
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
    satirlar, bulundu, link = [], threading.Event(), []

    def oku():
        for s in p.stdout:
            satirlar.append(s)
            del satirlar[:-40]
            m = re.search(r"https://(?!api\.)[a-z0-9-]+\.trycloudflare\.com", s)
            if m and not link:
                link.append(m.group())
                bulundu.set()
        bulundu.set()

    threading.Thread(target=oku, daemon=True).start()
    if not bulundu.wait(45) or not link:
        p.terminate()
        sys.exit("Tünel açılamadı:\n" + "".join(satirlar[-8:]))
    return p, link[0]


def main():
    if sys.argv[1:] not in ([], ["--internet"]):
        sys.exit(__doc__)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    ortam, tunel = dict(os.environ, PORT=PORT), None
    ortam.pop("SONKOR_DENEME", None)
    if sys.argv[1:]:
        tunel, link = tunel_ac(tunel_araci())
        ortam["DAVET"] = link
        print(f"\n  Arkadaşlarına gönder:  {link}\n  (Bu link oyun açık kaldıkça çalışır. Linki bilen herkes girebilir.)")
    sunucu = subprocess.Popen([sys.executable, str(KOK / "sunucu" / "sunucu.py")], env=ortam)
    try:
        time.sleep(1)
        if sunucu.poll() is None:
            webbrowser.open(f"http://localhost:{PORT}")
            sunucu.wait()
    except KeyboardInterrupt:
        pass
    finally:
        for p in (sunucu, tunel):
            if p and p.poll() is None:
                p.terminate()


if __name__ == "__main__":
    main()
