"""SON KOR kuralları. Sunucu yetkilidir: can, eşya, canavar ve zaman burada hesaplanır."""
import math
import random

from dunya import ERISIM, uret

GUNDUZ, GECE, SON_GECE = 80.0, 55.0, 95.0
AZAMI_OYUNCU = 8
AYAKTA, YERDE, KIVILCIM = 0, 1, 2
KOSU, COMEL, FENER, HAREKET = 1, 2, 4, 8
SURE = {"cali": 0.5, "sandik": 1.0, "komur": 0.9, "ates": 0.32, "depo": 0.4, "kaldir": 3.0, "kafes": 5.0, "cocuk": 0.5}
MENZIL = {"cali": 2.8, "sandik": 2.8, "komur": 2.8, "ates": 3.6, "depo": 3.4, "kaldir": 2.8, "kafes": 3.8, "cocuk": 2.8}
URETIM = {
    "balta": {"odun": 8, "hurda": 4, "azami": 2},
    "cuval": {"odun": 6, "hurda": 5, "azami": 2},
    "yatak": {"odun": 14, "hurda": 4, "azami": 3},
    "cit": {"odun": 12, "hurda": 0, "azami": 99},
    "mesale": {"odun": 4, "hurda": 2, "azami": 99},
    "sargi": {"odun": 0, "hurda": 5, "azami": 99},
}
UYANIS = {
    "kor": "KÖR uyandı. Seni göremez. Seni duyar.",
    "yanki": "YANKI uyandı. Birbirinizin yüzüne iyi bakın.",
    "budak": "BUDAK uyandı. Ağaçları sayın.",
}
YANKI_SOZ = ["gelsene bi", "burdayım", "çocuğu buldum gel", "ateşe dönme", "fenerini kapat", "beni takip et",
             "arkanda biri var", "yalnız gel", "bu taraf güvenli", "neden kaçıyosun"]


def uzak(ax, az, bx, bz):
    return math.hypot(ax - bx, az - bz)


def bozuk_ad(ad):
    """Yankı'nın taşıdığı ad: ilk bakışta doğru, dikkatle bakınca değil."""
    for i in range(1, len(ad) - 1):
        if ad[i] != ad[i + 1]:
            return ad[:i] + ad[i + 1] + ad[i] + ad[i + 2:]
    return ad + ad[-1:]


class Oyuncu:
    def __init__(self, kimlik, ad, renk, yolla):
        self.id, self.ad, self.renk, self.yolla = kimlik, ad, renk, yolla
        self.ist = {"odun": 0, "canavar": 0, "dusme": 0, "kaldirma": 0, "kurt": 0, "taklit": 0}
        self.cagri = self.son_sohbet = -9.0
        self.sifirla(0)

    def sifirla(self, sira):
        aci = sira * 1.1
        self.x, self.z = math.sin(aci) * 4.2, math.cos(aci) * 4.2
        self.yon, self.egim, self.bayrak, self.mik = aci, 0.0, 0, 0.0
        self.can, self.aclik, self.pil = 100.0, 100.0, 100.0
        self.durum, self.kanama = AYAKTA, 0.0
        self.odun = self.komur = self.hurda = 0
        self.yemek, self.sargi, self.mesale = 1, 1, 0
        self.tut, self.ilerleme = None, 0.0
        self.vurus = self.gurultu_t = -9.0
        self.butce = 4.0

    def yuk(self):
        return self.odun + self.komur + self.hurda

    def bakiyor(self, x, z, kosinus, menzil):
        dx, dz = x - self.x, z - self.z
        d = math.hypot(dx, dz)
        if d > menzil:
            return False
        return d < 0.6 or (-math.sin(self.yon) * dx - math.cos(self.yon) * dz) / d > kosinus

    def feneri_tutuyor(self, x, z):
        return self.durum == AYAKTA and self.bayrak & FENER and self.pil > 0 and self.bakiyor(x, z, 0.955, 19)


class Oda:
    def __init__(self, kod, tohum=None):
        self.kod, self.oyuncular, self.olaylar = kod, {}, []
        self.sayac, self.zaman, self.bos_sure = 0, 0.0, 0.0
        self.r = random.Random(tohum)
        self.kur(tohum)

    # ---------- kurulum ----------
    def kur(self, tohum=None):
        self.dunya = uret(tohum if tohum is not None else self.r.randrange(1 << 30))
        d = self.dunya
        self.evre = "lobi"
        self.can_agac = [4] * len(d["agac"])
        self.kesik, self.bos = {}, {"cali": {}, "sandik": {}, "komur": {}}
        self.yakit, self.seviye, self.tecrube = 70.0, 1, 0.0
        self.gece_no, self.tur, self.karanlik, self.kalan = 1, 1, False, GUNDUZ
        self.firtina, self.son = False, False
        self.kor_can = 2
        self.depo = {"odun": 0, "hurda": 0}
        self.duzey = {"balta": 0, "cuval": 0, "yatak": 0}
        self.cit, self.mesaleler = 0, []
        self.canavarlar, self.kurtlar = {}, {}
        self.gorulen, self.siradaki = set(), {}
        self.ist = {"odun": 0, "sure": 0.0}
        self.cocuklar = [{"ad": c["ad"], "x": c["x"], "z": c["z"], "durum": "kafes", "pid": 0} for c in d["cocuk"]]
        for i, c in enumerate(d["cocuk"]):
            for k in range(c["kurt"]):
                a = k * math.tau / c["kurt"]
                self.kurt_ekle(c["x"] + math.sin(a) * 6, c["z"] + math.cos(a) * 6, "bekci")
        for _ in range(7):
            a, u = self.r.uniform(0, math.tau), self.r.uniform(46, 140)
            self.kurt_ekle(math.sin(a) * u, math.cos(a) * u, "gezgin")

    def kurt_ekle(self, x, z, tur):
        self.sayac += 1
        self.kurtlar[self.sayac] = {"x": x, "z": z, "ex": x, "ez": z, "yon": 0.0, "can": 3, "tur": tur,
                                    "isir": 0.0, "hx": x, "hz": z, "bekle": 0.0, "hiz": 0}

    # ---------- yardımcılar ----------
    def olay(self, tur, **v):
        self.olaylar.append((None, {"o": tur, **v}))

    def ozel(self, p, tur, **v):
        self.olaylar.append((p.id, {"o": tur, **v}))

    def ayaktakiler(self):
        return [p for p in self.oyuncular.values() if p.durum == AYAKTA]

    def ates_r(self):
        return 0.0 if self.yakit <= 0 else (8 + 1.6 * self.seviye) * (0.45 + 0.55 * self.yakit / 100)

    def guvenli(self, x, z, pay=0.0):
        if self.yakit > 0 and math.hypot(x, z) < self.ates_r() + pay:
            return True
        return any(uzak(x, z, m["x"], m["z"]) < 6.5 + pay for m in self.mesaleler)

    def esik(self, seviye):
        return [0, 6, 18, 38, 65][seviye] * (0.7 + 0.3 * max(1, len(self.oyuncular)))

    def sigar(self, p):
        return 14 + 10 * self.duzey["cuval"] - p.yuk()

    def evde(self, ad):
        return any(c["ad"] == ad and c["durum"] == "ev" for c in self.cocuklar)

    def adim(self):
        """Şafakta kaç gece birden geçer."""
        return 3 + 3 * sum(c["durum"] == "ev" for c in self.cocuklar) + 2 * self.duzey["yatak"]

    def bedel(self, ne):
        t = URETIM[ne]
        kat = 1 + self.duzey.get(ne, 0) if ne in ("balta", "cuval") else 1
        return t["odun"] * kat, t["hurda"] * kat

    # ---------- oyuncu giriş/çıkış ----------
    def katil(self, ad, renk, yolla):
        self.sayac += 1
        p = Oyuncu(self.sayac, ad, renk, yolla)
        p.sifirla(len(self.oyuncular))
        self.oyuncular[p.id] = p
        self.olay("katildi", id=p.id, ad=ad)
        return p

    def ayril(self, pid):
        p = self.oyuncular.pop(pid, None)
        if p:
            for c in self.cocuklar:
                if c["durum"] == "takip" and c["pid"] == pid:
                    c["durum"] = "yolda"
            self.olay("ayrildi", id=pid, ad=p.ad)

    def tam_durum(self):
        return {"kesik": list(self.kesik), "bos": {k: list(v) for k, v in self.bos.items()},
                "bitti": self.sonuc if self.evre in ("kazandi", "kaybetti") else None}

    def baslat(self):
        if self.evre == "lobi" and self.oyuncular:
            self.evre = "oyun"
            self.olay("basladi")
            self.olay("yazi", s="Ateş sönmesin. Dört çocuk ormanda. 99 gece dayanın.", k="buyuk")

    def yeniden(self):
        if self.evre in ("kazandi", "kaybetti"):
            self.kur()
            for i, p in enumerate(self.oyuncular.values()):
                p.sifirla(i)
                p.ist = dict.fromkeys(p.ist, 0)
            return True
        return False

    # ---------- istemci mesajları ----------
    def konum(self, p, x, z, yon, egim, bayrak, mik):
        p.yon, p.egim, p.mik = yon, max(-1.5, min(1.5, egim)), max(0.0, min(1.0, mik))
        p.bayrak = bayrak & 15 if p.durum == AYAKTA else 0
        if p.durum == YERDE:
            return
        d = uzak(x, z, p.x, p.z)
        if d > p.butce + 0.5:  # ışınlanma denemesi ya da ağ kopması: geri çek
            self.ozel(p, "cek", x=p.x, z=p.z)
            return
        p.butce = max(0.0, p.butce - d)
        h = math.hypot(x, z)
        if h > 168:
            x, z = x / h * 168, z / h * 168
        p.x, p.z = x, z

    def salla(self, p):
        if p.durum != AYAKTA or self.zaman - p.vurus < 0.48:
            return
        p.vurus = p.gurultu_t = self.zaman
        self.olay("salla", id=p.id)
        en, hedef = 3.3, None
        for kid, k in self.kurtlar.items():
            d = uzak(p.x, p.z, k["x"], k["z"])
            if d < en and p.bakiyor(k["x"], k["z"], 0.5, 3.3):
                en, hedef = d, kid
        if hedef is not None:
            k = self.kurtlar[hedef]
            k["can"] -= 1 + self.duzey["balta"] * 0.5
            d = max(0.1, uzak(p.x, p.z, k["x"], k["z"]))
            k["x"] += (k["x"] - p.x) / d * 1.6
            k["z"] += (k["z"] - p.z) / d * 1.6
            k["isir"] = max(k["isir"], 0.7)
            if k["can"] <= 0:
                del self.kurtlar[hedef]
                p.ist["kurt"] += 1
                p.yemek = min(9, p.yemek + 1)
                self.olay("kurt_oldu", id=hedef, x=k["x"], z=k["z"])
                self.ozel(p, "aldi", s="+1 yemek")
            else:
                self.olay("kurt_vur", id=hedef)
            return
        en, hedef = 9e9, None
        for i, a in enumerate(self.dunya["agac"]):
            if i in self.kesik or abs(a[0] - p.x) > 3.4 or abs(a[1] - p.z) > 3.4:
                continue
            d = uzak(p.x, p.z, a[0], a[1])
            if d < en and p.bakiyor(a[0], a[1], 0.72, 3.2):
                en, hedef = d, i
        if hedef is None:
            return
        self.can_agac[hedef] -= 1 + self.duzey["balta"]
        self.olay("agac_vur", i=hedef, id=p.id)
        if self.can_agac[hedef] <= 0:
            self.kesik[hedef] = self.tur + 4
            alinan = min(3 + (self.dunya["agac"][hedef][2] > 1.2), max(0, self.sigar(p)))
            p.odun += alinan
            p.ist["odun"] += alinan
            self.olay("agac_dustu", i=hedef, y=math.atan2(self.dunya["agac"][hedef][0] - p.x, self.dunya["agac"][hedef][1] - p.z))
            self.ozel(p, "aldi", s=f"+{alinan} odun" if alinan else "Çuval dolu")

    def tutun(self, p, tur, i):
        yeni = (tur, i) if tur in SURE and isinstance(i, int) else None
        if yeni != p.tut:
            p.tut, p.ilerleme = yeni, 0.0

    def hedef_konum(self, p, tur, i):
        """Etkileşim hedefi geçerliyse konumu, değilse None."""
        d = self.dunya
        if tur in ("cali", "sandik", "komur"):
            return tuple(d[tur][i][:2]) if 0 <= i < len(d[tur]) and i not in self.bos[tur] else None
        if tur == "ates":
            return (0.0, 0.0) if p.odun or p.komur else None
        if tur == "depo":
            return (5.2, -5.2) if p.odun or p.hurda else None
        if tur == "kaldir":
            q = self.oyuncular.get(i)
            return (q.x, q.z) if q and q is not p and q.durum == YERDE else None
        if tur in ("kafes", "cocuk") and 0 <= i < 4:
            c = self.cocuklar[i]
            return (c["x"], c["z"]) if c["durum"] == ("kafes" if tur == "kafes" else "yolda") else None
        return None

    def tutma_adimi(self, p, dt):
        if not p.tut or p.durum != AYAKTA:
            p.tut, p.ilerleme = None, 0.0
            return
        tur, i = p.tut
        yer = self.hedef_konum(p, tur, i)
        if yer is None or uzak(p.x, p.z, *yer) > MENZIL[tur] + 0.4:
            p.tut, p.ilerleme = None, 0.0
            return
        birlikte = sum(q.tut == p.tut and q.durum == AYAKTA for q in self.oyuncular.values()) if tur in ("kafes", "kaldir") else 1
        p.ilerleme += dt * birlikte / SURE[tur]
        if p.ilerleme >= 1:
            p.ilerleme = 0.0
            self.tamamla(p, tur, i)

    def tamamla(self, p, tur, i):
        if tur != "ates":
            p.tut = None
        if tur == "ates":
            komur = p.komur > 0
            if komur:
                p.komur -= 1
            else:
                p.odun -= 1
            sonuk = self.yakit <= 0
            self.yakit = min(100.0, self.yakit + (22 if komur else 9))
            self.tecrube += 3 if komur else 1
            self.ist["odun"] += 1
            self.olay("besle", id=p.id)
            if sonuk:
                self.olay("yazi", s="Ateş yeniden yandı.", k="iyi")
            while self.seviye < 5 and self.tecrube >= self.esik(self.seviye):
                self.tecrube -= self.esik(self.seviye)
                self.seviye += 1
                self.olay("seviye", n=self.seviye)
                self.olay("yazi", s=f"Ateş büyüdü. Kara Sis {ERISIM[self.seviye - 1]} metreye çekildi.", k="iyi")
        elif tur == "depo":
            self.depo["odun"] += p.odun
            self.depo["hurda"] += p.hurda
            self.ozel(p, "aldi", s=f"Depoya: {p.odun} odun, {p.hurda} hurda")
            p.odun = p.hurda = 0
        elif tur == "cali":
            self.bos[tur][i] = self.tur + 2
            p.yemek = min(9, p.yemek + 1)
            self.olay("bosaldi", k=tur, i=i)
            self.ozel(p, "aldi", s="+1 yemek")
        elif tur == "komur":
            if self.sigar(p) <= 0:
                self.ozel(p, "aldi", s="Çuval dolu")
                return
            n = min(2, self.sigar(p))
            p.komur += n
            self.bos[tur][i] = self.tur + 3
            self.olay("bosaldi", k=tur, i=i)
            self.ozel(p, "aldi", s=f"+{n} kömür")
        elif tur == "sandik":
            self.bos[tur][i] = self.tur + 4
            uzaklik = math.hypot(*self.dunya["sandik"][i])
            n = min(self.r.randint(2, 3) + int(uzaklik > 60) + int(uzaklik > 100), max(0, self.sigar(p)))
            p.hurda += n
            ganimet = [f"+{n} hurda" if n else "Çuval dolu"]
            z = self.r.random()
            if z < 0.3:
                p.yemek = min(9, p.yemek + 1)
                ganimet.append("+1 yemek")
            elif z < 0.5:
                p.sargi = min(5, p.sargi + 1)
                ganimet.append("+1 sargı")
            elif z < 0.65:
                p.mesale = min(5, p.mesale + 1)
                ganimet.append("+1 meşale")
            elif z < 0.8:
                p.pil = 100.0
                ganimet.append("pil doldu")
            self.olay("bosaldi", k=tur, i=i)
            self.ozel(p, "aldi", s=", ".join(ganimet))
        elif tur == "kaldir":
            q = self.oyuncular[i]
            q.durum, q.can = AYAKTA, 45.0
            p.ist["kaldirma"] += 1
            self.olay("yazi", s=f"{p.ad}, {q.ad} adlı oyuncuyu ayağa kaldırdı.", k="iyi")
        elif tur in ("kafes", "cocuk"):
            c = self.cocuklar[i]
            c["durum"], c["pid"] = "takip", p.id
            if tur == "kafes":
                self.olay("kafes", i=i)
                self.olay("yazi", s=f"{c['ad']} serbest! Ateşe götürün.", k="iyi")

    def uret(self, p, ne):
        if p.durum != AYAKTA or ne not in URETIM or uzak(p.x, p.z, 5.2, -5.2) > 4.5:
            return
        odun, hurda = self.bedel(ne)
        if self.duzey.get(ne, 0) >= URETIM[ne]["azami"] or self.depo["odun"] < odun or self.depo["hurda"] < hurda:
            return
        if (ne == "cit" and self.cit >= 100) or (ne == "mesale" and p.mesale >= 5) or (ne == "sargi" and p.sargi >= 5):
            return
        self.depo["odun"] -= odun
        self.depo["hurda"] -= hurda
        if ne in self.duzey:
            self.duzey[ne] += 1
        elif ne == "cit":
            self.cit = 100
        elif ne == "mesale":
            p.mesale += 1
        else:
            p.sargi += 1
        self.olay("uretti", ne=ne, id=p.id)

    def kullan(self, p, ne):
        if p.durum != AYAKTA:
            return
        if ne == "yemek" and p.yemek and p.aclik < 97:
            p.yemek -= 1
            p.aclik = min(100.0, p.aclik + 30)
            p.can = min(100.0, p.can + 6)
            self.ozel(p, "ye")
        elif ne == "sargi" and p.sargi and p.can < 97:
            p.sargi -= 1
            p.can = min(100.0, p.can + 50)
            self.ozel(p, "sar")
        elif ne == "mesale" and p.mesale:
            p.mesale -= 1
            self.sayac += 1
            self.mesaleler.append({"id": self.sayac, "x": p.x - math.sin(p.yon), "z": p.z - math.cos(p.yon), "s": 150.0})

    def sohbet(self, p, s):
        if s and self.zaman - p.son_sohbet > 0.4:
            p.son_sohbet = self.zaman
            self.olay("sohbet", ad=p.ad, renk=p.renk, s=s)

    def yoklama(self, p):
        """R tuşu: 'Buradayım!' Gerçek oyuncuyu Yankı'dan ayırmanın sesli yolu."""
        if p.durum == AYAKTA and self.zaman - p.cagri > 2.5:
            p.cagri = p.gurultu_t = self.zaman
            self.olay("cagri", id=p.id)
            y = self.canavarlar.get("yanki")
            if y and self.gece_no >= 50 and y["hal"] in ("yaklas", "cagir") and self.r.random() < 0.6:
                y["yanit"] = self.zaman + 1.4  # geç oyunda o da cevap vermeyi öğrenir, biraz geç kalarak

    # ---------- hasar ----------
    def yarala(self, p, miktar, kim=None):
        if p.durum != AYAKTA or self.evre != "oyun":
            return
        p.can -= miktar
        if kim:
            self.ozel(p, "yara", k=kim)
        if kim in ("kor", "yanki", "budak"):
            p.ist["canavar"] += 1
        if p.can <= 0:
            p.can, p.durum, p.kanama = 0.0, YERDE, 45.0
            p.ist["dusme"] += 1
            p.bayrak = 0
            for c in self.cocuklar:
                if c["durum"] == "takip" and c["pid"] == p.id:
                    c["durum"] = "yolda"
            self.olay("dustu", id=p.id)
            self.olay("yazi", s=f"{p.ad} yere düştü!", k="kotu")

    def canlandir(self, p, can=60.0):
        aci = self.r.uniform(0, math.tau)
        p.x, p.z = math.sin(aci) * 3.4, math.cos(aci) * 3.4
        p.durum, p.can, p.aclik, p.pil = AYAKTA, can, max(p.aclik, 45.0), 100.0
        p.butce = 4.0
        self.ozel(p, "cek", x=p.x, z=p.z)

    # ---------- ana adım ----------
    def ilerlet(self, dt):
        self.zaman += dt
        for p in self.oyuncular.values():
            p.butce = min(7.0, p.butce + (14.0 if p.durum == KIVILCIM else 7.6) * dt)
        if self.evre != "oyun":
            return
        self.ist["sure"] += dt
        self.zaman_adimi(dt)
        if self.evre != "oyun":
            return
        hizi = 0.34 * (1.6 if self.firtina else 1) * (2.0 if self.son and self.karanlik else 1) * (0.75 if self.evde("Alaz") else 1)
        once = self.yakit
        self.yakit = max(0.0, self.yakit - hizi * dt)
        if once > 0 and self.yakit <= 0:
            self.olay("sondu")
            self.olay("yazi", s="ATEŞ SÖNDÜ. Artık hiçbir yer güvenli değil.", k="kotu")
        elif once > 25 >= self.yakit:
            self.olay("yazi", s="Ateş zayıflıyor. Işığın sınırı daralıyor.", k="kotu")
        for m in self.mesaleler:
            m["s"] -= dt
        self.mesaleler = [m for m in self.mesaleler if m["s"] > 0]
        for p in list(self.oyuncular.values()):
            self.oyuncu_adimi(p, dt)
        self.cocuk_adimi(dt)
        self.kurt_adimi(dt)
        for tur in list(self.canavarlar):
            getattr(self, "canavar_" + tur)(self.canavarlar[tur], dt)
        if self.karanlik:
            for tur, ne_zaman in list(self.siradaki.items()):
                if self.zaman >= ne_zaman and tur not in self.canavarlar:
                    self.canavar_dogur(tur)
        self.son_kontrol()

    def oyuncu_adimi(self, p, dt):
        if p.durum == YERDE:
            if not any(q.tut == ("kaldir", p.id) for q in self.oyuncular.values()):
                p.kanama -= dt
            if p.kanama <= 0:
                p.durum = KIVILCIM
                self.olay("yazi", s=f"{p.ad} bir kıvılcıma dönüştü. Şafakta geri gelecek.", k="kotu")
            return
        if p.durum == KIVILCIM:
            return
        self.tutma_adimi(p, dt)
        kosu = p.bayrak & KOSU and p.bayrak & HAREKET
        p.aclik = max(0.0, p.aclik - (0.34 if kosu else 0.18) * dt)
        atese = math.hypot(p.x, p.z)
        isinma = self.yakit > 0 and atese < self.ates_r()
        if p.bayrak & FENER:
            p.pil = max(0.0, p.pil - 1.15 * dt)
        if isinma:
            p.pil = min(100.0, p.pil + 9 * dt)
        if p.aclik <= 0:
            self.yarala(p, 1.3 * dt)
        elif isinma:
            p.can = min(100.0, p.can + 2.2 * dt)
        if atese > ERISIM[self.seviye - 1] + 4:
            self.yarala(p, 7 * dt)

    def cocuk_adimi(self, dt):
        for i, c in enumerate(self.cocuklar):
            if c["durum"] != "takip":
                continue
            p = self.oyuncular.get(c["pid"])
            if not p or p.durum != AYAKTA:
                c["durum"] = "yolda"
                continue
            d = uzak(c["x"], c["z"], p.x, p.z)
            if d > 1.7:
                v = min(d - 1.6, (9 if d > 6 else 6.4) * dt)
                c["x"] += (p.x - c["x"]) / d * v
                c["z"] += (p.z - c["z"]) / d * v
            if self.yakit > 0 and math.hypot(c["x"], c["z"]) < min(7.5, self.ates_r()):
                c["durum"] = "ev"
                a = 0.9 + i * 0.55
                c["x"], c["z"] = math.sin(a) * 5.6, math.cos(a) * 5.6
                hediye = {"Çınar": "Her şafak depoya odun getirecek.", "Defne": "Her şafak herkese yemek bulacak.",
                          "Alaz": "Ninnisi ateşi daha yavaş yakacak.", "Işıl": "Gece kimin geldiğini söyleyecek."}[c["ad"]]
                self.olay("kurtuldu", i=i)
                self.olay("yazi", s=f"{c['ad']} ateşin başında. {hediye}", k="iyi")

    # ---------- gece/gündüz ----------
    def zaman_adimi(self, dt):
        self.kalan -= dt
        if self.kalan > 0:
            return
        if self.karanlik:
            self.safak()
        else:
            self.aksam()

    def aksam(self):
        self.karanlik = True
        self.son = self.gece_no >= 99
        self.kalan = SON_GECE if self.son else GECE
        self.firtina = self.son or (self.tur >= 3 and self.r.random() < 0.3)
        self.olay("gece")
        n = max(1, len(self.oyuncular))
        if self.son:
            secim = ["kor", "yanki", "budak"]
            self.olay("yazi", s="99. GECE. Hepsi geliyor. Ateşi bırakmayın.", k="son")
        elif self.tur == 1:
            secim = []
            self.olay("yazi", s="İlk gece. Orman seni sadece izliyor.", k="buyuk")
        elif self.tur <= 4:
            secim = [["kor", "yanki", "budak"][self.tur - 2]]
        else:
            secim = self.r.sample(["kor", "yanki", "budak"], 2 if self.tur < 9 else 3)
        self.siradaki = {t: self.zaman + 3 + i * 7 for i, t in enumerate(secim)}
        for t in secim:
            if t not in self.gorulen or self.evde("Işıl"):
                self.olay("yazi", s=("" if t not in self.gorulen else "Işıl fısıldıyor: ") + UYANIS[t], k="kotu")
            self.gorulen.add(t)
        if self.tur % 3 == 0 or self.son:
            self.olay("uluma")
            self.olay("yazi", s="Kurtlar ateşten korkmuyor. Baltalara!", k="kotu")
            a0 = self.r.uniform(0, math.tau)
            for i in range(min(14, 1 + n + self.tur // 3)):
                a = a0 + self.r.uniform(-0.6, 0.6)
                self.kurt_ekle(math.sin(a) * (34 + i), math.cos(a) * (34 + i), "baskin")

    def safak(self):
        self.karanlik = self.firtina = False
        self.canavarlar, self.siradaki = {}, {}
        for k in [k for k, v in self.kurtlar.items() if v["tur"] == "baskin"]:
            del self.kurtlar[k]
        for p in self.oyuncular.values():
            if p.durum == KIVILCIM:
                self.canlandir(p)
        self.olay("safak")
        if self.son:
            self.bitir("kazandi")
            return
        gecen = self.adim()
        self.gece_no = min(99, self.gece_no + gecen)
        self.tur += 1
        self.kalan = GUNDUZ
        if self.evde("Çınar"):
            self.depo["odun"] += 8
        if self.evde("Defne"):
            for p in self.oyuncular.values():
                p.yemek = min(9, p.yemek + 1)
        self.olay("yazi", s=f"Şafak. {gecen} gece geride kaldı." if self.gece_no < 99 else "Son gündüz. Bu gece 99.", k="buyuk")
        geri = [i for i, t in self.kesik.items() if t <= self.tur]
        for i in geri:
            del self.kesik[i]
            self.can_agac[i] = 4
        dolan = {}
        for tur, bos in self.bos.items():
            dolan[tur] = [i for i, t in bos.items() if t <= self.tur]
            for i in dolan[tur]:
                del bos[i]
        self.olay("yenilendi", agac=geri, **dolan)
        if sum(k["tur"] == "gezgin" for k in self.kurtlar.values()) < 8:
            a = self.r.uniform(0, math.tau)
            self.kurt_ekle(math.sin(a) * 90, math.cos(a) * 90, "gezgin")

    def son_kontrol(self):
        if not self.oyuncular or self.ayaktakiler():
            return
        # Yerdekini kaldıracak kimse kalmadı
        if self.kor_can > 0 and self.yakit > 0:
            self.kor_can -= 1
            self.canavarlar = {}
            self.siradaki = {t: self.zaman + 14 for t in self.siradaki}
            for k in [k for k, v in self.kurtlar.items() if v["tur"] == "baskin"]:
                del self.kurtlar[k]
            for p in self.oyuncular.values():
                self.canlandir(p)
            self.olay("kor")
            self.olay("yazi", s=f"Ateş sizi geri çağırdı. Kalan kor: {self.kor_can}", k="son")
        else:
            self.bitir("kaybetti")

    def bitir(self, nasil):
        self.evre = nasil
        self.canavarlar = {}
        ps = list(self.oyuncular.values())
        sahte = max(ps, key=lambda p: p.ist["taklit"])
        self.sonuc = dict(nasil=nasil, gece=self.gece_no, sure=round(self.ist["sure"]), odun=self.ist["odun"],
                  cocuk=[c["ad"] for c in self.cocuklar if c["durum"] == "ev"],
                  kisiler=[{"ad": p.ad, "renk": p.renk, **p.ist} for p in ps],
                  sahte={"ad": bozuk_ad(sahte.ad), "renk": sahte.renk} if "yanki" in self.gorulen else None)
        self.olay("bitti", **self.sonuc)

    # ---------- yaratıklar ----------
    def yuru(self, c, hx, hz, v, dt, atesten_kork=True):
        d = uzak(c["x"], c["z"], hx, hz)
        if d < 0.05:
            return d
        c["yon"] = math.atan2(-(hx - c["x"]), -(hz - c["z"]))
        s = min(d, v * dt)
        nx, nz = c["x"] + (hx - c["x"]) / d * s, c["z"] + (hz - c["z"]) / d * s
        # Işığın içine giremez; ama ateş büyürken içeride kaldıysa dışarı çıkabilir
        if atesten_kork and self.guvenli(nx, nz) and not self.guvenli(c["x"], c["z"]):
            return d
        c["x"], c["z"] = nx, nz
        return d

    def kurt_adimi(self, dt):
        ayakta = self.ayaktakiler()
        for k in self.kurtlar.values():
            k["isir"] -= dt
            k["hiz"] = 0
            baskin = k["tur"] == "baskin"
            hedef = min(ayakta, key=lambda p: uzak(p.x, p.z, k["x"], k["z"]), default=None)
            gorus = 999 if baskin else (12 if not self.karanlik else 15)
            if hedef and not baskin:
                if hedef.bayrak & COMEL:
                    gorus *= 0.5
                if self.guvenli(hedef.x, hedef.z) or uzak(k["x"], k["z"], k["ex"], k["ez"]) > 34:
                    hedef = None
            if hedef and uzak(hedef.x, hedef.z, k["x"], k["z"]) < gorus:
                r = math.hypot(k["x"], k["z"])
                if baskin and self.cit > 0 and 16.2 < r < 17.6 and math.hypot(hedef.x, hedef.z) < 16:
                    if k["isir"] <= 0:
                        k["isir"] = 1.0
                        self.cit = max(0, self.cit - 5)
                        self.olay("cit_vur", x=k["x"], z=k["z"])
                    continue
                k["hiz"] = 2
                d = uzak(hedef.x, hedef.z, k["x"], k["z"])
                if d > 1.5:
                    self.yuru(k, hedef.x, hedef.z, 5.7, dt, not baskin)
                else:
                    k["yon"] = math.atan2(-(hedef.x - k["x"]), -(hedef.z - k["z"]))
                    if k["isir"] <= 0:
                        k["isir"] = 1.25
                        self.olay("isirdi", id=hedef.id, x=k["x"], z=k["z"])
                        self.yarala(hedef, 11, "kurt")
                continue
            k["bekle"] -= dt
            if k["bekle"] <= 0:
                k["bekle"] = self.r.uniform(3, 8)
                a, u = self.r.uniform(0, math.tau), self.r.uniform(1, 5 if k["tur"] == "bekci" else 14)
                k["hx"], k["hz"] = k["ex"] + math.sin(a) * u, k["ez"] + math.cos(a) * u
            if uzak(k["x"], k["z"], k["hx"], k["hz"]) > 0.5:
                k["hiz"] = 1
                self.yuru(k, k["hx"], k["hz"], 1.7, dt)

    def av(self, x=None, z=None):
        """Işığın dışındaki, tercihen yalnız kalmış oyuncu."""
        aday = [p for p in self.ayaktakiler() if not self.guvenli(p.x, p.z)]
        if not aday:
            return None
        if x is not None:
            return min(aday, key=lambda p: uzak(p.x, p.z, x, z))
        hepsi = self.ayaktakiler()
        return max(aday, key=lambda p: min([uzak(p.x, p.z, q.x, q.z) for q in hepsi if q is not p], default=0) + self.r.random())

    def canavar_dogur(self, tur):
        p = self.av()
        if not p:
            hepsi = self.ayaktakiler()
            if not hepsi:
                return
            p = self.r.choice(hepsi)
        for _ in range(30):
            a = p.yon + self.r.uniform(-1.3, 1.3)  # arkasından
            u = self.r.uniform(26, 36)
            x, z = p.x + math.sin(a) * u, p.z + math.cos(a) * u
            if not self.guvenli(x, z, 3) and math.hypot(x, z) < 160:
                break
        else:
            return
        c = {"x": x, "z": z, "yon": 0.0, "hal": "", "t": self.zaman, "isik": 0.0}
        if tur == "kor":
            c.update(hal="gez", hx=p.x, hz=p.z)
        elif tur == "budak":
            c.update(hal="don")
        else:
            digerleri = [q for q in self.oyuncular.values() if q is not p]
            uzaktakiler = [q for q in digerleri if uzak(q.x, q.z, p.x, p.z) > 22]
            k = self.r.choice(uzaktakiler or digerleri or [p])
            k.ist["taklit"] += 1
            c.update(hal="yaklas", hedef=p.id, ad=bozuk_ad(k.ad), renk=k.renk, soz=self.zaman + 2.5, yanit=0.0)
        self.canavarlar[tur] = c
        self.olay("belirdi", k=tur, x=x, z=z)

    def kaybol(self, tur, sure):
        self.canavarlar.pop(tur, None)
        self.siradaki[tur] = self.zaman + sure * (0.6 if self.son else 1)

    def saldir(self, tur, p, hasar, sure):
        self.olay("saldiri", k=tur, id=p.id)
        self.yarala(p, hasar, tur)
        self.kaybol(tur, sure)

    def ses_yaricapi(self, p):
        r = 0.0
        if p.bayrak & HAREKET:
            r = 24.0 if p.bayrak & KOSU else 2.5 if p.bayrak & COMEL else 10.0
        if self.zaman - p.gurultu_t < 0.7:
            r = max(r, 26.0)
        return max(r, p.mik * 28.0)  # gerçek mikrofon sesi (isteğe bağlı)

    def canavar_kor(self, c, dt):
        """Kör: görmez, duyar. Kıpırdamadan durana dokunmaz."""
        en, duyulan = 0.0, None
        for p in self.ayaktakiler():
            d = uzak(p.x, p.z, c["x"], c["z"])
            s = self.ses_yaricapi(p)
            if d < s and s / (d + 1) > en:
                en, duyulan = s / (d + 1), p
            if (d < 1.7 and s > 0) or d < 0.8:
                if not self.guvenli(p.x, p.z):
                    self.saldir("kor", p, 40, 16)
                    return
        if duyulan:
            if c["hal"] != "kos":
                self.olay("duydu", x=c["x"], z=c["z"])
            c.update(hal="kos", hx=duyulan.x, hz=duyulan.z, t=self.zaman)
        if c["hal"] == "kos":
            onceki = c["x"], c["z"]
            if self.yuru(c, c["hx"], c["hz"], 7.4, dt) < 0.6 or onceki == (c["x"], c["z"]):
                c.update(hal="kokla", t=self.zaman)
        elif c["hal"] == "kokla":
            if self.zaman - c["t"] > 2.6:
                p = self.av(c["x"], c["z"])
                a, u = self.r.uniform(0, math.tau), self.r.uniform(5, 13)
                mx, mz = (p.x, p.z) if p else (c["x"], c["z"])
                c.update(hal="gez", hx=mx + math.sin(a) * u, hz=mz + math.cos(a) * u, t=self.zaman)
        elif self.yuru(c, c["hx"], c["hz"], 2.1, dt) < 0.6 or self.zaman - c["t"] > 9:
            c.update(hal="kokla", t=self.zaman)

    def canavar_budak(self, c, dt):
        """Budak: bakıldığında yalnızca bir ağaçtır. Kimse bakmıyorken yürür."""
        izleniyor = any(p.bakiyor(c["x"], c["z"], 0.6, 60) for p in self.ayaktakiler())
        fener = any(p.feneri_tutuyor(c["x"], c["z"]) for p in self.ayaktakiler())
        c["isik"] = c["isik"] + dt if fener else max(0.0, c["isik"] - dt * 0.5)
        if c["isik"] > 2.6:
            self.olay("kacti", k="budak", x=c["x"], z=c["z"])
            self.kaybol("budak", 15)
            return
        p = self.av(c["x"], c["z"])
        c["hal"] = "don"
        if izleniyor or not p:
            return
        c["hal"] = "yuru"
        if self.yuru(c, p.x, p.z, 8.2, dt) < 1.9:
            self.saldir("budak", p, 45, 16)

    def canavar_yanki(self, c, dt):
        """Yankı: arkadaşının kılığına girer. Feneri hiç yanmaz, adı hep biraz yanlıştır."""
        if c["hal"] == "acik":
            if self.zaman - c["t"] > 1.3:
                self.kaybol("yanki", 17)
            return
        p = self.oyuncular.get(c["hedef"])
        if any(q.feneri_tutuyor(c["x"], c["z"]) for q in self.ayaktakiler()):
            c["isik"] += dt
        else:
            c["isik"] = max(0.0, c["isik"] - dt * 0.4)
        if c["isik"] > 1.0:
            c.update(hal="acik", t=self.zaman)
            self.olay("kacti", k="yanki", x=c["x"], z=c["z"])
            return
        if not p or p.durum != AYAKTA:
            self.kaybol("yanki", 8)
            return
        if c["yanit"] and self.zaman >= c["yanit"]:
            c["yanit"] = 0.0
            self.olay("cagri", id=0)
        d = uzak(c["x"], c["z"], p.x, p.z)
        if c["hal"] != "atil" and self.zaman >= c["soz"]:
            c["soz"] = self.zaman + self.r.uniform(7, 12)
            self.ozel(p, "sohbet", ad=c["ad"], renk=c["renk"], s=self.r.choice(YANKI_SOZ))
        if self.guvenli(p.x, p.z):
            # Işığın kıyısında durup bakar, sonra başkasını arar
            self.yuru(c, p.x, p.z, 3.4, dt)
            c["yon"] = math.atan2(-(p.x - c["x"]), -(p.z - c["z"]))
            if c["hal"] == "atil":
                c["hal"] = "yaklas"
            if self.zaman - c["t"] > 16:
                self.kaybol("yanki", 7)
            return
        if c["hal"] == "yaklas":
            if d > 5.5:
                self.yuru(c, p.x, p.z, 3.9 if d < 20 else 6.0, dt)
            else:
                c.update(hal="cagir", t=self.zaman)
        elif c["hal"] == "cagir":
            c["yon"] = math.atan2(-(p.x - c["x"]), -(p.z - c["z"]))
            if d > 9:
                c.update(hal="yaklas", t=self.zaman)
            elif self.zaman - c["t"] > 3.2 or d < 2.4:
                c.update(hal="atil", t=self.zaman)
        elif c["hal"] == "atil":
            if self.yuru(c, p.x, p.z, 7.3, dt) < 1.7:
                self.saldir("yanki", p, 35, 17)
            elif self.zaman - c["t"] > 6:
                c.update(hal="yaklas", t=self.zaman)

    # ---------- anlık görüntü ----------
    def goruntu(self):
        y2 = lambda v: round(v, 2)
        hal = {"gez": 0, "kos": 1, "kokla": 2, "don": 0, "yuru": 1, "yaklas": 1, "cagir": 2, "atil": 3, "acik": 4}
        o = []
        for p in self.oyuncular.values():
            o.append([p.id, y2(p.x), y2(p.z), y2(p.yon), y2(p.egim), p.bayrak if p.pil > 0 else p.bayrak & ~FENER, p.durum, round(p.can),
                      round(p.kanama), 1 if p.tut else 0])
        c = []
        for t, m in self.canavarlar.items():
            c.append([t, y2(m["x"]), y2(m["z"]), y2(m["yon"]), hal[m["hal"]], m.get("ad", ""), m.get("renk", 0), y2(m["isik"])])
        return {"t": "s", "z": y2(self.zaman), "e": self.evre, "o": o, "c": c,
                "k": [[i, y2(k["x"]), y2(k["z"]), y2(k["yon"]), k["hiz"]] for i, k in self.kurtlar.items()],
                "b": [[y2(k["x"]), y2(k["z"]), k["durum"], k["pid"]] for k in self.cocuklar],
                "m": [[m["id"], y2(m["x"]), y2(m["z"]), round(m["s"])] for m in self.mesaleler],
                "a": [round(self.yakit, 1), self.seviye, y2(self.tecrube / self.esik(self.seviye) if self.seviye < 5 else 1), y2(self.ates_r())],
                "g": [self.gece_no, int(self.karanlik), round(self.kalan, 1), int(self.firtina), int(self.son), self.adim(), self.kor_can],
                "d": [self.depo["odun"], self.depo["hurda"], self.duzey["balta"], self.duzey["cuval"], self.duzey["yatak"], self.cit],
                "r": ERISIM[self.seviye - 1]}

    def kisisel(self, p):
        return [round(p.can), round(p.aclik), round(p.pil), p.odun, p.komur, p.hurda, p.yemek, p.sargi, p.mesale,
                14 + 10 * self.duzey["cuval"], round(p.ilerleme, 2), round(p.kanama)]
