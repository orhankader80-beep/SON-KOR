# SON KOR, Cloudflare sürümü

Oyna: https://son-kor.sonkor-oyun.workers.dev

Oyunu tek linkle açılır yapan ayrı kopya. Ana klasördeki dosyaları değiştirmez, yalnızca okur.

- `hazirla.py`: oyunu ve kuralları ana klasörden buraya kopyalar. Ana oyun değişince yeniden çalıştır.
- `giris.js`: oyuncuyu oda koduna göre odasına gönderir.
- `oda/giris.py`: odayı çalıştırır, kurallar `sunucu/oyun.py` dosyasının kopyasından gelir.
- `deneme.py`: bilgisayarda çalışan kopyayı sahte oyuncularla dener (`--uzun` yaklaşık 105 saniye sürer).

Araçlar ana klasördeki `araclar/` içinde, komutlardan önce bu klasörde bir kez:

```bash
export PATH="$PWD/../araclar/node/bin:$PWD/../araclar/cf/node_modules/.bin:$PATH"
```

Bilgisayarda denemek (http://127.0.0.1:8790):

```bash
python3 hazirla.py && wrangler dev -c wrangler.jsonc -c oda/wrangler.jsonc --port 8790
```

Yayına almak (önce oda, sonra oyun):

```bash
python3 hazirla.py && wrangler deploy -c oda/wrangler.jsonc && wrangler deploy -c wrangler.jsonc
```

Ücretsiz planın günlük sınırı dolarsa oyun ertesi gün 03.00'e (Türkiye saati) kadar açılmaz, para istenmez.
