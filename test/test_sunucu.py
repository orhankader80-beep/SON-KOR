"""Kural ve ağ testleri. Çalıştır: python3 test/test_sunucu.py"""
import asyncio
import base64
import json
import math
import os
import struct
import subprocess
import sys
import time
import unittest
import zlib

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(KOK, "sunucu"))
import oyun  # noqa: E402
from oyun import AYAKTA, COMEL, FENER, HAREKET, KIVILCIM, KOSU, YERDE, Oda, bozuk_ad  # noqa: E402

DT = 1 / 15


def oda(n=1, tohum=5):
    o = Oda("TEST", tohum)
    ps = [o.katil(f"Oyuncu{i}", i, lambda *_: None) for i in range(n)]
    o.baslat()
    o.kurtlar.clear()
    return o, ps


def ilerle(o, sn, her=None):
    for _ in range(int(sn / DT)):
        if her:
            her()
        o.ilerlet(DT)


def yerlestir(p, x, z, yon=0.0, bayrak=0):
    p.x, p.z, p.yon, p.bayrak = x, z, yon, bayrak


def bak(p, x, z):
    p.yon = math.atan2(-(x - p.x), -(z - p.z))


def gece(o, tur=2):
    o.karanlik, o.kalan, o.tur = True, 999, tur


class Kurallar(unittest.TestCase):
    def test_dunya_ayni_tohum(self):
        self.assertEqual(oyun.uret(9), oyun.uret(9))
        for t in range(12):
            w = oyun.uret(t)
            for tur in ("sandik", "komur", "cali"):
                for x, z in w[tur]:
                    self.assertGreater(math.hypot(x, z), 14)
            for c in w["cocuk"]:  # kafesin içinde ağaç olmasın
                self.assertTrue(all(math.hypot(a[0] - c["x"], a[1] - c["z"]) > 4 for a in w["agac"]))

    def test_agac_kesme_ve_ates(self):
        o, (p,) = oda()
        i = next(i for i, a in enumerate(o.dunya["agac"]) if math.hypot(a[0], a[1]) < 36)
        a = o.dunya["agac"][i]
        yerlestir(p, a[0] + 2, a[1]); bak(p, a[0], a[1])
        for _ in range(4):
            o.salla(p); o.zaman += 0.6
        self.assertIn(i, o.kesik)
        self.assertGreaterEqual(p.odun, 3)
        yerlestir(p, 2, 0)
        once = o.yakit
        o.tutun(p, "ates", 0); ilerle(o, 1.4)
        self.assertEqual(p.odun, 0 if a[2] <= 1.2 else p.odun)
        self.assertGreater(o.yakit, once)

    def test_isinlanma_reddedilir(self):
        o, (p,) = oda()
        x = p.x
        o.konum(p, x + 60, p.z, 0, 0, 0, 0)
        self.assertEqual(p.x, x)
        for _ in range(30):
            o.konum(p, p.x + 6.6 * DT, p.z, 0, 0, HAREKET | KOSU, 0); o.ilerlet(DT)
        self.assertAlmostEqual(p.x, x + 30 * 6.6 * DT, places=3)

    def test_kor_duyar_ama_gormez(self):
        for bayrak, olmeli in ((0, False), (HAREKET | KOSU, True)):
            o, (p,) = oda(); gece(o)
            yerlestir(p, 30, 0, 0, bayrak)
            o.canavar_dogur("kor")
            o.canavarlar["kor"].update(x=44, z=0, hx=44, hz=1)
            ilerle(o, 3)
            self.assertEqual(p.can < 90, olmeli, f"bayrak={bayrak} can={p.can}")

    def test_kor_mikrofonu_duyar(self):
        o, (p,) = oda(); gece(o)
        yerlestir(p, 30, 0); p.mik = 0.9
        o.canavar_dogur("kor"); o.canavarlar["kor"].update(x=44, z=0, hx=44, hz=1)
        ilerle(o, 3)
        self.assertLess(p.can, 90)

    def test_budak_bakinca_donar(self):
        for bakan in (True, False):
            o, (p,) = oda(); gece(o)
            yerlestir(p, 30, 0); bak(p, 44 if bakan else 0, 0)
            o.canavar_dogur("budak"); c = o.canavarlar["budak"]; c.update(x=44, z=0)
            ilerle(o, 2.5)
            self.assertEqual(p.can > 90, bakan)
            if bakan:
                self.assertEqual((c["x"], c["z"]), (44, 0))

    def test_yanki_kilik_ve_fener(self):
        o, (p, q) = oda(2); gece(o)
        yerlestir(p, 30, 0); yerlestir(q, 2, 0)
        o.canavar_dogur("yanki"); c = o.canavarlar["yanki"]
        self.assertNotIn(c["ad"], ("Oyuncu0", "Oyuncu1"))
        c.update(x=38, z=0, hedef=p.id); bak(p, 38, 0); p.bayrak = FENER
        def takip():
            if "yanki" in o.canavarlar: bak(p, o.canavarlar["yanki"]["x"], o.canavarlar["yanki"]["z"])
        ilerle(o, 1.5, takip)
        self.assertEqual(o.canavarlar.get("yanki", {}).get("hal"), "acik")
        ilerle(o, 2, takip)
        self.assertNotIn("yanki", o.canavarlar)
        self.assertGreater(p.can, 90)

    def test_yanki_isiksizsa_saldirir(self):
        o, (p, q) = oda(2); gece(o)
        yerlestir(p, 34, 0); yerlestir(q, 2, 0)
        o.canavar_dogur("yanki"); o.canavarlar["yanki"].update(x=42, z=0, hedef=p.id)
        ilerle(o, 8)
        self.assertLess(p.can, 90)
        self.assertEqual(p.ist["canavar"], 1)

    def test_bozuk_ad(self):
        for ad in ("Mehmet", "Ali", "Ab", "x", "aaa", "Elif 2"):
            self.assertNotEqual(bozuk_ad(ad), ad)

    def test_canavar_isiga_giremez(self):
        for tur in ("kor", "budak", "yanki"):
            o, (p,) = oda(); gece(o)
            yerlestir(p, 3, 0, 0, HAREKET | KOSU)
            o.canavar_dogur(tur)
            for _ in range(int(12 / DT)):
                o.yakit = 100
                o.ilerlet(DT)
                for c in o.canavarlar.values():
                    self.assertFalse(o.guvenli(c["x"], c["z"], -0.6), tur)
            self.assertGreater(p.can, 90, tur)

    def test_kaldirma_birlikte_hizli(self):
        sureler = []
        for n in (2, 3):
            o, ps = oda(n)
            for p in ps:
                yerlestir(p, 5, 0)
            o.yarala(ps[0], 200, "kurt")
            self.assertEqual(ps[0].durum, YERDE)
            t = 0
            while ps[0].durum == YERDE and t < 10:
                for p in ps[1:]:
                    o.tutun(p, "kaldir", ps[0].id)
                o.ilerlet(DT); t += DT
            sureler.append(t)
        self.assertLess(sureler[1], sureler[0] * 0.75)

    def test_kivilcim_safakta_doner(self):
        o, (p, q) = oda(2)
        o.yarala(p, 200); ilerle(o, 46)
        self.assertEqual(p.durum, KIVILCIM)
        o.karanlik, o.kalan = True, 0.01; o.ilerlet(DT)
        self.assertEqual(p.durum, AYAKTA)

    def test_kor_can_sonra_kayip(self):
        o, (p,) = oda()
        for kalan in (1, 0):
            o.yarala(p, 500); o.ilerlet(DT)
            self.assertEqual((o.kor_can, p.durum, o.evre), (kalan, AYAKTA, "oyun"))
        o.yarala(p, 500); o.ilerlet(DT)
        self.assertEqual(o.evre, "kaybetti")
        self.assertTrue(o.yeniden())
        self.assertEqual((o.evre, p.can, o.gece_no), ("lobi", 100.0, 1))

    def test_cocuk_kurtarma_gunleri_hizlandirir(self):
        o, (p,) = oda()
        c = o.cocuklar[0]
        self.assertEqual(o.adim(), 3)
        o.seviye = 2
        yerlestir(p, c["x"] + 2, c["z"])
        o.tutun(p, "kafes", 0); ilerle(o, 5.2)
        self.assertEqual(c["durum"], "takip")
        while math.hypot(p.x, p.z) > 4 and o.evre == "oyun":
            d = math.hypot(p.x, p.z)
            o.konum(p, p.x - p.x / d * 3.9 * DT, p.z - p.z / d * 3.9 * DT, 0, 0, HAREKET, 0)
            o.yakit = 100; o.ilerlet(DT)
        ilerle(o, 2)
        self.assertEqual(c["durum"], "ev")
        self.assertEqual(o.adim(), 6)

    def test_uretim_bedeli(self):
        o, (p,) = oda()
        yerlestir(p, 5, -4)
        o.uret(p, "balta"); self.assertEqual(o.duzey["balta"], 0)
        o.depo = {"odun": 24, "hurda": 12}
        for _ in range(4): o.uret(p, "balta")
        self.assertEqual((o.duzey["balta"], o.depo), (2, {"odun": 0, "hurda": 0}))

    def test_kara_sis(self):
        o, (p,) = oda(); yerlestir(p, 60, 0); ilerle(o, 3)
        self.assertLess(p.can, 85)

    def test_son_gece_kazanilir(self):
        o, (p,) = oda()
        o.gece_no, o.kalan = 99, 0.01
        def besle(): o.yakit = 100; p.can = 100; p.aclik = 100
        ilerle(o, 100, besle)
        self.assertEqual(o.evre, "kazandi")

    def test_cogunluk_icin_tam_oyun(self):
        """Rastgele hareketle uzun koşu: hata atmamalı, değerler sınırda kalmalı."""
        import random
        r = random.Random(3)
        o, ps = oda(5)
        for i in range(int(600 / DT)):
            for p in ps:
                if r.random() < 0.05: p.hedef = r.uniform(0, 6.28)
                a = getattr(p, "hedef", 0)
                o.konum(p, p.x + math.sin(a) * 0.25, p.z + math.cos(a) * 0.25, a, 0, r.randrange(16), 0)
                if r.random() < 0.05: o.salla(p)
                if r.random() < 0.02: o.kullan(p, r.choice(["yemek", "sargi", "mesale"]))
                if r.random() < 0.01: o.yoklama(p)
            o.ilerlet(DT); json.dumps(o.goruntu()); o.olaylar.clear()
            if o.evre != "oyun": o.yeniden(); o.baslat()
            self.assertTrue(0 <= o.yakit <= 100)


class Istemci:
    async def ac(self, port, **gir):
        self.o, self.y = await asyncio.open_connection("127.0.0.1", port, limit=1 << 22)
        self.y.write(b"GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: " + base64.b64encode(os.urandom(16)) + b"\r\n\r\n")
        assert b"101" in await self.o.readuntil(b"\r\n\r\n")
        self.yolla({"t": "gir", **gir})
        return self

    def yolla(self, m):
        v = json.dumps(m).encode(); k = os.urandom(4)
        bas = bytes([0x81, 0x80 | len(v)]) if len(v) < 126 else struct.pack("!BBH", 0x81, 0xFE, len(v))
        self.y.write(bas + k + bytes(b ^ k[i & 3] for i, b in enumerate(v)))

    async def al(self, tur, sart=lambda m: True, sure=4):
        async def don():
            while True:
                _, n = await self.o.readexactly(2)
                if n == 126: n = struct.unpack("!H", await self.o.readexactly(2))[0]
                elif n == 127: n = struct.unpack("!Q", await self.o.readexactly(8))[0]
                m = json.loads(await self.o.readexactly(n))
                if m["t"] == tur and sart(m): return m
        return await asyncio.wait_for(don(), sure)


class Ag(unittest.IsolatedAsyncioTestCase):
    PORT = 3198

    @classmethod
    def setUpClass(cls):
        cls.s = subprocess.Popen([sys.executable, os.path.join(KOK, "sunucu", "sunucu.py")], env={**os.environ, "PORT": str(cls.PORT), "ADRES": "127.0.0.1"}, stdout=subprocess.DEVNULL)
        time.sleep(0.8)

    @classmethod
    def tearDownClass(cls):
        cls.s.terminate(); cls.s.wait()

    async def test_iki_oyuncu_birbirini_gorur(self):
        a = await Istemci().ac(self.PORT, ad="Ece", renk=1)
        w = await a.al("w")
        b = await Istemci().ac(self.PORT, ad="Ece", renk=2, oda=w["oda"].lower())
        w2 = await b.al("w")
        self.assertEqual(w["dunya"]["tohum"], w2["dunya"]["tohum"])
        self.assertEqual([k[1] for k in w2["kisiler"]], ["Ece", "Ece 2"])
        b.yolla({"t": "basla"})  # kurucu olmayan başlatamaz
        await asyncio.sleep(0.3)
        self.assertEqual((await a.al("s"))["e"], "lobi")
        a.yolla({"t": "basla"})
        await b.al("s", lambda m: m["e"] == "oyun")
        s = await b.al("s"); x, z = next((o[1], o[2]) for o in s["o"] if o[0] == w2["sen"])
        b.yolla({"t": "p", "x": x + 1, "z": z, "y": 0.5, "p": 0, "f": 4, "m": 0})
        await a.al("s", lambda m: any(o[0] == w2["sen"] and abs(o[1] - x - 1) < 0.02 and o[5] == 4 for o in m["o"]))
        b.yolla({"t": "c", "s": "  merhaba \u202e "})
        e = await a.al("e", lambda m: any(o["o"] == "sohbet" for o in m["l"]))
        self.assertEqual(next(o["s"] for o in e["l"] if o["o"] == "sohbet"), "merhaba")
        a.y.close()
        self.assertEqual((await b.al("kurucu"))["id"], w2["sen"])

    async def test_bozuk_veri_dusurmez(self):
        a = await Istemci().ac(self.PORT, ad="", renk="kotu")
        await a.al("w")
        for m in ([1], {"t": "p", "x": "a", "z": None, "f": 1e400}, {"t": "h", "k": ["x"], "i": 0}, {"t": "h", "k": "cali", "i": -5},
                  {"t": "u", "n": {}}, {"t": "k"}, {"t": "dbg", "oda": {"gece_no": 99}}, {"t": "c", "s": {"a": 1}}, {"t": 5}):
            a.yolla(m)
        await asyncio.sleep(0.3)
        for _ in range(12):
            s = await a.al("s")
        self.assertEqual(s["g"][0], 1)

    async def test_http(self):
        async def al(yol):
            o, y = await asyncio.open_connection("127.0.0.1", self.PORT)
            y.write(f"GET {yol} HTTP/1.1\r\nHost: x\r\n\r\n".encode()); return await o.read()
        for yol in ("/../sunucu/oyun.py", "/..%2fsunucu/oyun.py", "//etc/passwd", "/js"):
            self.assertIn(b"404", (await al(yol)).split(b"\r\n")[0], yol)

        async def tam(yol, ek=""):
            o, y = await asyncio.open_connection("127.0.0.1", self.PORT)
            y.write(f"GET {yol} HTTP/1.1\r\nHost: x\r\n{ek}\r\n".encode()); bas, _, govde = (await o.read()).partition(b"\r\n\r\n"); return bas.decode(), govde
        ham = open(os.path.join(KOK, "public", "js", "oyun.js"), "rb").read()
        bas, govde = await tam("/js/oyun.js")
        self.assertEqual(govde, ham); self.assertNotIn("gzip", bas)
        bas, govde = await tam("/js/oyun.js", "Accept-Encoding: gzip, br\r\n")
        self.assertIn("Content-Encoding: gzip", bas); self.assertEqual(zlib.decompress(govde, 31), ham)
        etiket = next(q.split(": ")[1] for q in bas.split("\r\n") if q.startswith("ETag"))
        bas, govde = await tam("/js/oyun.js", f"If-None-Match: {etiket}\r\n")
        self.assertIn("304", bas.split("\r\n")[0]); self.assertEqual(govde, b"")

    async def test_sikistirma(self):
        async def ac(teklif):
            o, y = await asyncio.open_connection("127.0.0.1", self.PORT)
            y.write(f"GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: AAAA\r\nSec-WebSocket-Extensions: {teklif}\r\n\r\n".encode())
            return o, y, (await o.readuntil(b"\r\n\r\n")).decode()
        def yolla(y, v):  # sıkışık, maskeli istemci mesajı
            c = zlib.compressobj(6, zlib.DEFLATED, -15); v = (c.compress(v) + c.flush(zlib.Z_SYNC_FLUSH))[:-4]; k = os.urandom(4)
            y.write((bytes([0xC1, 0x80 | len(v)]) if len(v) < 126 else struct.pack("!BBH", 0xC1, 0xFE, len(v))) + k + bytes(b ^ k[i & 3] for i, b in enumerate(v)))
        o, y, bas = await ac("permessage-deflate; client_max_window_bits"); self.assertIn("permessage-deflate", bas)
        yolla(y, json.dumps({"t": "gir", "ad": "Ece"}).encode()); acici, tel, ham, tur = zlib.decompressobj(-15), 0, 0, set()
        for _ in range(12):
            b0, n = await asyncio.wait_for(o.readexactly(2), 4); self.assertEqual(b0, 0xC1)
            if n == 126: n = struct.unpack("!H", await o.readexactly(2))[0]
            elif n == 127: n = struct.unpack("!Q", await o.readexactly(8))[0]
            v = acici.decompress(await o.readexactly(n) + b"\x00\x00\xff\xff"); tel += n; ham += len(v); tur.add(json.loads(v)["t"])
        self.assertTrue({"w", "s"} <= tur); self.assertLess(tel, ham / 2)
        yolla(y, b"x" * 3_000_000)  # açılınca dev olan mesaj bağlantıyı kapatır, sunucuyu yormaz
        await asyncio.wait_for(o.read(), 4)
        self.assertNotIn("permessage-deflate", (await ac("permessage-deflate; server_max_window_bits=10"))[2])


if __name__ == "__main__":
    unittest.main()
