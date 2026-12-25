#!/usr/bin/env python3
"""Bilgisayarda çalışan Cloudflare kopyasını sahte oyuncularla dener: python3 deneme.py [port ...] [--uzun]"""
import asyncio
import base64
import json
import os
import struct
import sys
import time


class Bot:
    async def gir(self, port, oda, ad):
        self.r, self.w = await asyncio.open_connection("127.0.0.1", port, limit=1 << 22)
        anahtar = base64.b64encode(os.urandom(16)).decode()
        self.w.write((f"GET /ws?oda={oda} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                      f"Sec-WebSocket-Key: {anahtar}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        await asyncio.wait_for(self.r.readuntil(b"\r\n\r\n"), 20)
        self.yolla({"t": "gir", "ad": ad, "oda": oda, "renk": 0})
        self.w_mesaji = await self.al("w")
        return self

    def yolla(self, m):
        b, k = json.dumps(m).encode(), os.urandom(4)
        self.w.write(bytes([129, 128 | len(b)]) + k + bytes(c ^ k[j % 4] for j, c in enumerate(b)))

    async def bir(self):
        while True:
            h = await self.r.readexactly(2)
            n = h[1] & 127
            if n > 125:
                n = int.from_bytes(await self.r.readexactly(2 if n == 126 else 8), "big")
            d = await self.r.readexactly(n)
            if h[0] & 15 == 1:
                return json.loads(d)

    async def al(self, tur, sart=lambda m: True, sure=20):
        async def don():
            while True:
                m = await self.bir()
                if m["t"] == tur and sart(m):
                    return m
        return await asyncio.wait_for(don(), sure)


async def bosluk(port, kod, bekle):
    """Oyuncu girip çıkar, 5 sn sonra bir daha girip çıkar, sonra oda `bekle` saniye boş kalır."""
    t = []
    for ara in (5, bekle, 0):
        b = await Bot().gir(port, kod, "Ece")
        t.append(b.w_mesaji["dunya"]["tohum"])
        if ara:
            b.w.close()
            await asyncio.sleep(ara)
    b.yolla({"t": "basla"})
    n, bas = 0, time.monotonic()
    try:
        while time.monotonic() - bas < 2:
            n += (await asyncio.wait_for(b.bir(), 1))["t"] == "s"
    except Exception as e:
        n = type(e).__name__
    b.w.close()
    return f"{port} {kod}: 5 sn sonra aynı dünya {t[0] == t[1]}, {bekle} sn sonra yeni dünya {t[2] != t[0]}, 2 sn'de güncelleme {n}"


async def kopma(port):
    a, sureler = await Bot().gir(port, "KOPA", "A"), []
    for bekle in (0, 0, 1, 1):
        b = await Bot().gir(port, "KOPA", "B")
        await asyncio.sleep(bekle)
        b.w.close()
        t = time.monotonic()
        try:
            await a.al("e", lambda m: any(o["o"] == "ayrildi" for o in m["l"]))
            sureler.append(round(time.monotonic() - t, 2))
        except asyncio.TimeoutError:
            sureler.append(">20")
    a.w.close()
    return f"{port} kopan oyuncu kaç sn'de düştü: {sureler}"


async def ana():
    portlar = [int(a) for a in sys.argv[1:] if a.isdigit()] or [8790]
    isler = [kopma(p) for p in portlar]
    isler += [bosluk(p, f"BO{h}{k}", s) for p in portlar for s, h in ((96, "S"), (20, "K")) for k in "ABC" if s < 60 or "--uzun" in sys.argv]
    for i in asyncio.as_completed(isler):
        print(await i, flush=True)

asyncio.run(ana())
