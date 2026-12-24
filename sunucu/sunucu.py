#!/usr/bin/env python3
"""SON KOR sunucusu. Yalnızca Python standart kütüphanesi: HTTP + WebSocket tek portta."""
import asyncio
import base64
import hashlib
import json
import math
import os
import random
import re
import socket
import struct
import sys
import time
import traceback
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from oyun import AZAMI_OYUNCU, Oda  # noqa: E402

KOK = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public"))
PORT = int(os.environ.get("PORT", 3099))
DENEME = os.environ.get("SONKOR_DENEME") == "1"  # yalnızca testler için hile komutları
TURLER = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
          ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp",
          ".gltf": "model/gltf+json", ".bin": "application/octet-stream", ".txt": "text/plain; charset=utf-8"}
SIKISIR = {".html", ".js", ".css", ".svg", ".gltf", ".bin", ".txt"}
HARFLER = "ABCDEFGHJKLMNPRSTUVYZ"
AZAMI_ODA, TIK = 30, 1 / 15
DAVET = ""  # arkadaşlara gönderilecek adres (yerel ağ ya da internet tüneli)
odalar = {}
dosyalar = {}  # yol -> (değişme zamanı, etiket, ham, gzip)


class Baglanti:
    def __init__(self, okur, yazar, sikistir=False):
        self.okur, self.yazar, self.acik = okur, yazar, True
        # Ardışık görüntüler birbirine çok benzer: ortak pencereyle trafik yaklaşık sekizde bire iner
        self.sikici = zlib.compressobj(6, zlib.DEFLATED, -15, 8) if sikistir else None

    def cerceve(self, veri, tur=1):
        if not self.acik:
            return
        bayrak = 0x80 | tur
        if self.sikici and tur == 1:
            veri = (self.sikici.compress(veri) + self.sikici.flush(zlib.Z_SYNC_FLUSH))[:-4]
            bayrak |= 0x40
        n = len(veri)
        bas = bytes([bayrak])
        bas += bytes([n]) if n < 126 else struct.pack("!BH", 126, n) if n < 65536 else struct.pack("!BQ", 127, n)
        self.yazar.write(bas + veri)

    def yolla(self, nesne, atlanabilir=False):
        # Yavaş bağlantıda anlık görüntü biriktirme, bir sonraki zaten günceli taşır
        birikmis = self.yazar.transport.get_write_buffer_size() if self.acik else 0
        if atlanabilir and birikmis > 120_000:
            return
        if birikmis > 4_000_000:
            self.acik = False
            self.yazar.transport.abort()
            return
        self.cerceve(json.dumps(nesne, ensure_ascii=False, separators=(",", ":")).encode())

    async def mesaj(self):
        """Sıradaki metin mesajı; bağlantı biterse None."""
        while True:
            b0, b1 = await self.okur.readexactly(2)
            n = b1 & 127
            if n == 126:
                n = struct.unpack("!H", await self.okur.readexactly(2))[0]
            if n > 4096 or not b1 & 128 or not b0 & 128:
                return None  # istemci mesajları kısa, maskeli ve tek parça olmalı
            maske = await self.okur.readexactly(4)
            veri = bytes(b ^ maske[i & 3] for i, b in enumerate(await self.okur.readexactly(n)))
            if b0 & 0x40:  # istemci de sıkıştırabilir
                if not self.sikici:
                    return None
                acici = zlib.decompressobj(-15)
                try:
                    veri = acici.decompress(veri + b"\x00\x00\xff\xff", 4096)
                except zlib.error:
                    return None
                if acici.unconsumed_tail:
                    return None
            tur = b0 & 15
            if tur == 8:
                return None
            if tur == 9:
                self.cerceve(veri, 10)
            elif tur == 1:
                return veri.decode("utf-8", "replace")


def temiz(s, n):
    return re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]", "", str(s))).strip()[:n]


def sayi(v, varsayilan=0.0):
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) else varsayilan


def metin(v):
    return v if isinstance(v, str) else ""


def dagit(oda):
    """Biriken olayları ve anlık görüntüyü herkese yolla."""
    olaylar, oda.olaylar = oda.olaylar, []
    g = oda.goruntu()
    for p in list(oda.oyuncular.values()):
        benim = [o for kime, o in olaylar if kime is None or kime == p.id]
        if benim:
            p.yolla({"t": "e", "l": benim})
        p.yolla({**g, "sen": oda.kisisel(p)}, True)


async def oda_dongusu(oda):
    son = time.monotonic()
    while True:
        await asyncio.sleep(max(0.001, TIK - (time.monotonic() - son)))
        simdi = time.monotonic()
        dt, son = min(0.2, simdi - son), simdi
        if oda.oyuncular:
            oda.bos_sure = 0
        else:
            oda.bos_sure += dt
            if oda.bos_sure > 90:  # kopan ekip bu sürede dönebilir
                odalar.pop(oda.kod, None)
                return
            continue
        try:
            oda.ilerlet(dt)
            dagit(oda)
        except Exception:  # bir odadaki hata diğer odaları düşürmesin
            traceback.print_exc()


def dunya_mesaji(oda, p):
    return {"t": "w", "sen": p.id, "oda": oda.kod, "dunya": oda.dunya, "durum": oda.tam_durum(),
            "kisiler": [[q.id, q.ad, q.renk] for q in oda.oyuncular.values()], "kurucu": next(iter(oda.oyuncular)), "davet": DAVET}


def isle(oda, p, m):
    t = m.get("t")
    if t == "p":
        oda.konum(p, sayi(m.get("x"), p.x), sayi(m.get("z"), p.z), sayi(m.get("y")), sayi(m.get("p")), int(sayi(m.get("f"))), sayi(m.get("m")))
    elif t == "v":
        oda.salla(p)
    elif t == "h":
        oda.tutun(p, metin(m.get("k")), m.get("i"))
    elif t == "u":
        oda.uret(p, metin(m.get("n")))
    elif t == "k":
        oda.kullan(p, metin(m.get("n")))
    elif t == "c":
        oda.sohbet(p, temiz(metin(m.get("s")), 120))
    elif t == "r":
        oda.yoklama(p)
    elif t == "basla":
        if p.id == next(iter(oda.oyuncular)):
            oda.baslat()
    elif t == "tekrar":
        if p.id == next(iter(oda.oyuncular)) and oda.yeniden():
            for q in oda.oyuncular.values():
                q.yolla(dunya_mesaji(oda, q))
    elif t == "dbg" and DENEME:
        for k, v in m.get("oda", {}).items():
            setattr(oda, k, v)
        for k, v in m.get("ben", {}).items():
            setattr(p, k, v)
        if "x" in m.get("ben", {}):
            oda.ozel(p, "cek", x=p.x, z=p.z)
        if m.get("dogur"):
            oda.canavar_dogur(m["dogur"])


async def soket(b):
    ham = await asyncio.wait_for(b.mesaj(), 15)
    m = json.loads(ham) if ham else None
    if not isinstance(m, dict) or m.get("t") != "gir":
        return
    ad = temiz(m.get("ad", ""), 14) or "Kampçı"
    kod = re.sub(r"[^A-Z]", "", str(m.get("oda", "")).upper())[:4]
    if len(kod) != 4:
        if len(odalar) >= AZAMI_ODA:
            b.yolla({"t": "hata", "s": "Sunucuda boş oda kalmadı."})
            return
        while len(kod) != 4 or kod in odalar:
            kod = "".join(random.choice(HARFLER) for _ in range(4))
    if kod not in odalar:
        if len(odalar) >= AZAMI_ODA:
            b.yolla({"t": "hata", "s": "Sunucuda boş oda kalmadı."})
            return
        odalar[kod] = Oda(kod)
        odalar[kod].gorev = asyncio.create_task(oda_dongusu(odalar[kod]))
    oda = odalar[kod]
    if len(oda.oyuncular) >= AZAMI_OYUNCU:
        b.yolla({"t": "hata", "s": f"Bu oda dolu ({AZAMI_OYUNCU} kişi)."})
        return
    adlar = {q.ad for q in oda.oyuncular.values()}
    asil, n = ad, 2
    while ad in adlar:
        ad, n = f"{asil[:12]} {n}", n + 1
    p = oda.katil(ad, int(sayi(m.get("renk"))) % 8, b.yolla)
    b.yolla(dunya_mesaji(oda, p))
    for q in oda.oyuncular.values():
        if q is not p:
            q.yolla({"t": "kisi", "l": [p.id, p.ad, p.renk]})
    jeton, son = 60.0, time.monotonic()
    try:
        while (ham := await b.mesaj()) is not None:
            simdi = time.monotonic()
            jeton, son = min(60.0, jeton + (simdi - son) * 50), simdi
            if jeton < 1:
                continue
            jeton -= 1
            try:
                m = json.loads(ham)
            except ValueError:
                continue
            if isinstance(m, dict):
                isle(oda, p, m)
    finally:
        oda.ayril(p.id)
        if oda.oyuncular:
            kurucu = next(iter(oda.oyuncular))
            for q in oda.oyuncular.values():
                q.yolla({"t": "kurucu", "id": kurucu})


def sikistirma_uygun(teklif):
    """Tarayıcının permessage-deflate önerisi olduğu gibi kabul edilebilir mi?"""
    for t in teklif.lower().split(","):
        ad, *ek = [q.strip() for q in t.split(";")]
        if ad == "permessage-deflate" and not any(e.startswith("server_") for e in ek):
            return True
    return False


def dosya_oku(dosya, uzanti):
    st = os.stat(dosya)
    imza = (st.st_mtime_ns, st.st_size)
    kayit = dosyalar.get(dosya)
    if not kayit or kayit[0] != imza:
        with open(dosya, "rb") as f:
            ham = f.read()
        gz = None
        if uzanti in SIKISIR:
            z = zlib.compressobj(6, zlib.DEFLATED, 31)
            gz = z.compress(ham) + z.flush()
        kayit = dosyalar[dosya] = (imza, '"' + hashlib.sha256(ham).hexdigest()[:20] + '"', ham, gz)
    return kayit[1:]


async def karsila(okur, yazar):
    try:
        istek = (await asyncio.wait_for(okur.readuntil(b"\r\n\r\n"), 15)).decode("latin-1").split("\r\n")
        yontem, yol, *_ = istek[0].split(" ")
        bas = {k.strip().lower(): v.strip() for k, _, v in (s.partition(":") for s in istek[1:] if ":" in s)}
        if bas.get("upgrade", "").lower() == "websocket" and "sec-websocket-key" in bas:
            anahtar = base64.b64encode(hashlib.sha1((bas["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
            sikistir = sikistirma_uygun(bas.get("sec-websocket-extensions", ""))
            ek = "Sec-WebSocket-Extensions: permessage-deflate; client_no_context_takeover\r\n" if sikistir else ""
            yazar.write(f"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {anahtar}\r\n{ek}\r\n".encode())
            yazar.get_extra_info("socket").setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            b = Baglanti(okur, yazar, sikistir)
            try:
                await soket(b)
                await yazar.drain()
            finally:
                b.acik = False
            return
        yol = yol.split("?")[0]
        dosya = os.path.realpath(os.path.join(KOK, "index.html" if yol == "/" else yol.lstrip("/")))
        uzanti = os.path.splitext(dosya)[1]
        ekler = ""
        durum, tur, govde = "404 Not Found", "text/plain; charset=utf-8", "Bulunamadı".encode()
        if yontem in ("GET", "HEAD") and dosya.startswith(KOK + os.sep) and uzanti in TURLER and os.path.isfile(dosya):
            etiket, govde, gz = dosya_oku(dosya, uzanti)
            durum, tur, ekler = "200 OK", TURLER[uzanti], f"ETag: {etiket}\r\nVary: Accept-Encoding\r\n"
            if etiket in bas.get("if-none-match", ""):
                durum, govde = "304 Not Modified", b""
            elif gz and "gzip" in bas.get("accept-encoding", ""):
                govde, ekler = gz, ekler + "Content-Encoding: gzip\r\n"
        kalici = yol.startswith(("/varlik/", "/lib/")) and durum[0] != "4"
        onbellek = "public, max-age=86400" if kalici else "no-cache"
        yazar.write(f"HTTP/1.1 {durum}\r\nContent-Type: {tur}\r\nContent-Length: {len(govde)}\r\n{ekler}Cache-Control: {onbellek}\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n".encode())
        if yontem != "HEAD":
            yazar.write(govde)
        await yazar.drain()
    except (asyncio.IncompleteReadError, asyncio.TimeoutError, asyncio.LimitOverrunError, ConnectionError, ValueError):
        pass
    finally:
        yazar.close()


def yerel_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.0.2.1", 9))  # paket gitmez, yalnızca hangi ağ kartının seçildiği öğrenilir
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


async def ana():
    global DAVET
    DAVET = os.environ.get("DAVET") or (f"http://{yerel_ip()}:{PORT}" if yerel_ip() else "")
    sunucu = await asyncio.start_server(karsila, os.environ.get("ADRES", "0.0.0.0"), PORT)
    print(f"\n  SON KOR yanıyor.\n\n  Sen:                    http://localhost:{PORT}")
    if yerel_ip():
        print(f"  Aynı Wi-Fi'daki dostlar: http://{yerel_ip()}:{PORT}")
    print("  Uzaktaki dostlar:       OYNA.md dosyasına bak\n\n  Durdurmak için Ctrl+C\n", flush=True)
    async with sunucu:
        await sunucu.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(ana())
    except KeyboardInterrupt:
        print("\n  Ateş söndürüldü.")
