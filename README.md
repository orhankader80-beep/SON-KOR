# SON KOR

Tarayıcıda çalışan, 1-8 kişilik, birinci şahıs 3D orman oyunu. Bilgisayarda ve telefonda oynanır; arkadaşların linkle girer, hiçbir şey kurmaz.

Ateş sönmesin, dört çocuğu bulun, 99. geceyi görün.

```bash
python3 oyna.py              # aynı Wi-Fi'daki arkadaşlarla
python3 oyna.py --internet   # uzaktaki arkadaşlarla
```

Sürekli açık bir adres için: [Render'a kur](https://render.com/deploy?repo=https://github.com/orhankader80-beep/SON-KOR). Ücretsiz planda 15 dakika kimse girmezse uyur, sonraki ilk açılış yaklaşık bir dakika sürer.

Python 3 yeterli, ek paket gerekmez. Tuşlar, telefon düğmeleri ve ayarlar: [OYNA.md](OYNA.md)

| Klasör | İçinde |
|---|---|
| `public/` | oyunun tarayıcı tarafı (three.js) |
| `sunucu/` | oyun sunucusu, yalnız Python standart kitaplığı |
| `test/` | sunucu testleri: `python3 test/test_sunucu.py` |

Kaplamalar ve modeller Poly Haven (CC0), görüntü kitaplığı three.js (MIT).
