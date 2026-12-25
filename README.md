# SON KOR

Tarayıcıda çalışan, 1-8 kişilik, birinci şahıs 3D orman oyunu. Bilgisayarda ve telefonda oynanır; arkadaşların linkle girer, hiçbir şey kurmaz.

Ateş sönmesin, dört çocuğu bulun, 99. geceyi görün.

```bash
python3 oyna.py              # aynı Wi-Fi'daki arkadaşlarla
python3 oyna.py --internet   # uzaktaki arkadaşlarla
```

**Hemen oyna: https://son-kor.sonkor-oyun.workers.dev** (kurulum yok, linke tıklayan girer). Bu sürümün dosyaları ve yayınlama adımları: [cloudflare/](cloudflare/OKUBENI.md)

Python 3 yeterli, ek paket gerekmez. Tuşlar, telefon düğmeleri ve ayarlar: [OYNA.md](OYNA.md)

| Klasör | İçinde |
|---|---|
| `public/` | oyunun tarayıcı tarafı (three.js) |
| `sunucu/` | oyun sunucusu, yalnız Python standart kitaplığı |
| `test/` | sunucu testleri: `python3 test/test_sunucu.py` |

Kaplamalar ve modeller Poly Haven (CC0), görüntü kitaplığı three.js (MIT).
