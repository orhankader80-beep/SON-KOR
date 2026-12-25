"""Bir oda = bir Durable Object. Oyunun kendi sunucu kodunu Cloudflare WebSocket'ine bağlar."""
import asyncio
import json
import time
from urllib.parse import parse_qs, urlparse

import sunucu
from js import WebSocketPair
from pyodide.ffi import create_proxy
from workers import DurableObject, Response, WorkerEntrypoint


sunucu.AZAMI_ODA = 1 << 30  # her oda ayrı nesne olduğundan ortak sınır gerekmez
bosaldi = {}  # oda kodu -> son oyuncunun çıktığı an


def unut(kod):
    bosaldi.pop(kod, None)
    oda = sunucu.odalar.pop(kod, None)
    if oda:
        oda.gorev.cancel()


class Baglanti:
    """sunucu.Baglanti ile aynı iki işi yapar: yolla() ve mesaj()."""

    def __init__(self, ws, kod):
        self.ws, self.kod, self.acik, self.ilk = ws, kod, True, True
        self.kuyruk = asyncio.Queue()
        self.vekil = [create_proxy(self.geldi), create_proxy(self.bitti)]
        ws.addEventListener("message", self.vekil[0])
        ws.addEventListener("close", self.vekil[1])
        ws.addEventListener("error", self.vekil[1])

    def geldi(self, olay):
        veri = olay.data
        if not isinstance(veri, str) or len(veri) > 4096 or self.kuyruk.qsize() > 200:
            self.bitti()
        elif self.acik:
            self.kuyruk.put_nowait(veri)

    def bitti(self, *_):
        if self.acik:
            self.acik = False
            self.kuyruk.put_nowait(None)

    def yolla(self, nesne, atlanabilir=False):
        if self.acik:
            try:
                self.ws.send(json.dumps(nesne, ensure_ascii=False, separators=(",", ":")))
            except Exception:  # karşı taraf kapanmış
                self.bitti()

    async def mesaj(self):
        veri = await self.kuyruk.get()
        if veri is None or not self.ilk:
            return veri
        self.ilk = False  # oda kodunu istemci değil, bağlandığı adres belirler
        try:
            m = json.loads(veri)
            return json.dumps({**m, "oda": self.kod})
        except (ValueError, TypeError):
            return None

    def kapat(self):
        self.acik = False
        try:
            self.ws.close(1000, "")
        except Exception:
            pass
        for v in self.vekil:
            v.destroy()


class OdaNesnesi(DurableObject):
    def __init__(self, ctx, env):
        super().__init__(ctx, env)
        sunucu.DENEME = getattr(env, "SONKOR_DENEME", None) == "1"  # yalnız bilgisayardaki testte açılır
        self.isler, self.taze = set(), True

    async def fetch(self, istek):
        s = parse_qs(urlparse(istek.url).query)
        kod = s["kod"][0]
        # Cloudflare boş nesneyi uyutunca oda belleğin bir köşesinde donmuş kalabilir: onu sürdürme, yenisini kur
        if self.taze:
            self.taze = False
            unut(kod)
        for eski in [k for k, t in bosaldi.items() if time.monotonic() - t > 120]:
            unut(eski)
        if "yeni" in s and kod in sunucu.odalar:
            return Response("dolu", status=409)
        istemci, ws = WebSocketPair.new().object_values()
        ws.accept()
        g = asyncio.create_task(self.oyna(Baglanti(ws, kod), kod))
        self.isler.add(g)
        g.add_done_callback(self.isler.discard)
        return Response(None, status=101, web_socket=istemci)

    async def oyna(self, b, kod):
        bosaldi.pop(kod, None)
        try:
            await sunucu.soket(b)
        except (asyncio.TimeoutError, ValueError):
            pass
        finally:
            b.kapat()
            if kod in sunucu.odalar and not sunucu.odalar[kod].oyuncular:
                bosaldi[kod] = time.monotonic()


class Default(WorkerEntrypoint):
    async def fetch(self, istek):
        return Response("Bulunamadı", status=404)
