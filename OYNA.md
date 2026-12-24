# SON KOR

Birinci şahıs, 3D, 1-8 kişilik orman oyunu. Tarayıcıda çalışır; arkadaşların hiçbir şey kurmaz.

## Başlat

Aynı evdeyseniz:

```bash
python3 oyna.py
```

Uzaktaki arkadaşlar için:

```bash
python3 oyna.py --internet
```

İkincisi ekrana bir `https://….trycloudflare.com` linki yazar. Odayı kur, **Davet linkini kopyala**'ya bas ve gönder.
Link, bilgisayarındaki oyunu geçici olarak internete açar: linki bilen herkes girebilir, pencereyi kapatınca biter.
Aynı Wi-Fi'daki arkadaşların giremiyorsa bilgisayarının güvenlik duvarı 3099 numaralı kapıyı kapatıyordur.

## Amaç

Ateş sönmesin, 99. geceyi görün. Dört çocuk ormanda, kafeste; geceleri şarkı söylerler, sesi takip edin.
Her kurtarılan çocuk ve her yatak bir şafakta daha çok gece geçirir. Ateş büyüdükçe orman açılır.

## Tuşlar

| Tuş | İş |
|---|---|
| W A S D, Shift, C, Boşluk | yürü, koş, çömel, zıpla |
| Sol tık | balta: ağaç kes, kurt kovala |
| E (basılı tut) | topla, ateşi besle, depoya bırak, arkadaşını kaldır, kafes sök |
| F | fener (pil ateşin yanında dolar) |
| Q | tezgâh (ateşin yanındaki masa) |
| 1, 2, 3 | ye, sargı, meşale dik |
| R | ıslık: "ben gerçeğim" |
| T | yaz |

## Telefonda

Linki telefonun tarayıcısında aç, dokunmatik düğmeler kendiliğinden gelir. Telefonu yan tut.

- **Sol yarı:** parmağını koyduğun yerde yürüme çubuğu çıkar. İyice ileri itersen koşarsın.
- **Sağ yarı:** sürükleyerek etrafa bak.
- **Balta:** basılı tut. Tutarken parmağını kaydırırsan bakış da döner.
- **Basılı tut (el):** ateş, sandık, kafes ya da düşen arkadaş gibi bir şeye yaklaşınca çıkar.
- **Tezgâh:** masaya yaklaşınca çıkar. **Ye, Sargı, Meşale** çantanda varsa görünür.
- **Ayar:** bakış hassasiyeti, ses, görüntü ve korku.

iPhone'da tam ekran için sayfayı Paylaş menüsünden *Ana Ekrana Ekle* ile aç.

## Ayarlar

Bilgisayarda oyun sırasında Esc, sonra **Ayarlar**.

- **Korku:** Varsayılan *Hafif*: ani korkutma ve çığlık yok, yaratıklar daha yumuşak. İsteyen *Tam* seçer; herkes kendi ekranı için ayarlar.
- **Görüntü:** *Otomatik* kare hızını korumak için çözünürlüğü kendi ayarlar. Güçlü ekran kartında *Sinematik* dene.
- **Mikrofon** (isteğe bağlı): bağırırsan ormandaki kulaklı şey duyar. Ses kaydedilmez ve gönderilmez, yalnız yükseklik gider. Tarayıcılar bunu sadece `https` linkte ya da `localhost`'ta açar.

## Sürprizi bozan bölüm

<details><summary>Yaratıklar nasıl çalışıyor?</summary>

- **Kör** görmez, duyar. Çömel, koşma, ağaç kesme.
- **Yankı** bir arkadaşının kılığına girer. Adında iki harfin yeri değişiktir ve feneri hiç yanmaz. R ile ıslık isteyin: ilk 50 gece cevap veremez.
- **Budak** kuru bir ağaca benzer ve yalnız kimse bakmazken yürür. Fenerini üstünde tut.

</details>

## Emeği geçenler

Kaplamalar ve modeller: Poly Haven (CC0). Görüntü kütüphanesi: three.js (MIT). Sesler, yaratıklar ve oyunun kendisi bu proje için üretildi.
