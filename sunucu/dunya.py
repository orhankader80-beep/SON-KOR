"""Orman üretimi: aynı tohum her oyuncuda aynı ormanı verir (sunucu üretir, istemciye yollar)."""
import math
import random

YARICAP = 150
# Ateş seviyesine göre gezilebilen yarıçap (1..5)
ERISIM = [38, 62, 88, 116, 150]
COCUKLAR = [
    {"ad": "Çınar", "uzak": 50, "kurt": 2},
    {"ad": "Defne", "uzak": 76, "kurt": 3},
    {"ad": "Alaz", "uzak": 102, "kurt": 4},
    {"ad": "Işıl", "uzak": 132, "kurt": 5},
]


def uret(tohum):
    r = random.Random(tohum)
    dolu = [(0.0, 0.0, 17.0)]  # (x, z, yarıçap): üst üste binmeyi önler

    def bos(x, z, yer):
        return all((x - a) ** 2 + (z - b) ** 2 > (yer + c) ** 2 for a, b, c in dolu)

    def koy(en_az, en_cok, yer, deneme=200):
        x = z = 0.0
        for _ in range(deneme):
            aci = r.uniform(0, math.tau)
            d = math.sqrt(r.uniform(en_az ** 2, en_cok ** 2))
            x, z = math.sin(aci) * d, math.cos(aci) * d
            if bos(x, z, yer):
                break
        dolu.append((x, z, yer))
        return round(x, 2), round(z, 2)

    cocuklar = []
    baslangic = r.uniform(0, math.tau)
    for i, c in enumerate(COCUKLAR):
        aci = baslangic + i * 2.4 + r.uniform(-0.35, 0.35)
        x, z = math.sin(aci) * c["uzak"], math.cos(aci) * c["uzak"]
        dolu.append((x, z, 7.0))
        cocuklar.append({"ad": c["ad"], "x": round(x, 2), "z": round(z, 2), "kurt": c["kurt"]})

    kulubeler, sandiklar = [], []
    for bant in [(23, 33), (40, 58), (44, 60), (66, 84), (68, 86), (92, 112), (94, 112), (120, 142), (120, 142)]:
        x, z = koy(*bant, 7.5)
        yon = r.randrange(4)  # kapının baktığı yön, 90 derecelik adımlarla
        kulubeler.append([x, z, yon])
        for lx, lz in r.sample([(-2.0, -1.6), (2.0, -1.6), (-2.0, 1.0), (2.0, 1.0)], r.choice([2, 2, 3])):
            c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][yon]
            sandiklar.append([round(x + lx * c + lz * s, 2), round(z - lx * s + lz * c, 2)])
    for bant in [(20, 36)] * 3 + [(40, 60)] * 3 + [(64, 86)] * 4 + [(90, 114)] * 4 + [(118, 146)] * 4:
        sandiklar.append(list(koy(*bant, 1.6)))

    komur = [list(koy(*b, 1.8)) for b in [(20, 36)] * 4 + [(38, 60)] * 6 + [(62, 88)] * 7 + [(88, 146)] * 13]
    cali = [list(koy(*b, 1.4)) for b in [(19, 36)] * 8 + [(38, 60)] * 9 + [(62, 88)] * 9 + [(88, 146)] * 14]
    kaya = [[*koy(20, 160, 1.6), round(r.uniform(0.6, 1.9), 2)] for _ in range(80)]

    # Ağaçlar: hücre tabanlı aralık denetimi (binlerce noktada hızlı kalsın)
    hucre, agac = {}, []
    engeller = list(dolu)
    while len(agac) < 1250:
        aci, d = r.uniform(0, math.tau), math.sqrt(r.uniform(18 ** 2, 168 ** 2))
        x, z = math.sin(aci) * d, math.cos(aci) * d
        hx, hz = int(x // 3), int(z // 3)
        if any((x - a) ** 2 + (z - b) ** 2 < 8.2 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in hucre.get((hx + i, hz + j), ())):
            continue
        if any((x - a) ** 2 + (z - b) ** 2 < (c * 0.75 + 0.6) ** 2 for a, b, c in engeller):
            continue
        hucre.setdefault((hx, hz), []).append((x, z))
        tur = 2 if r.random() < 0.13 else r.randrange(2)  # 0-1 çam, 2 kuru ağaç
        agac.append([round(x, 2), round(z, 2), round(r.uniform(0.8, 1.45), 2), tur])

    return {"tohum": tohum, "agac": agac, "kaya": kaya, "cali": cali, "komur": komur,
            "sandik": sandiklar, "kulube": kulubeler, "cocuk": cocuklar}
