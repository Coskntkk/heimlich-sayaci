# Heimlich Sayacı

Türkiye'de kaç gündür kimseye Heimlich manevrası yapılmadı: https://coskntkk.github.io/heimlich-sayaci/

- `data/cases.json`: vakalar. `date` ilk haberin, `last` aynı olaya dair son haberin günü.
- `scripts/update.mjs`: Google Haberler başlıklarını okur, yeni vakaları ekler. `.github/workflows/update.yml` bunu dört saatte bir çalıştırır.
- `scripts/cases.mjs`: başlıktan şehir, kurtaran ve boğaza kaçan şeyi çıkarır; aynı şehirden peş peşe gelen haberleri tek vaka sayar, başlıklarda farklı ilçeler yazıyorsa ayırır.
- `scripts/places.mjs`: ilçe adları. Şehri bulunamayan haber sayılmaz, eksik ilçeyi buraya ekle.

Yanlış vaka: `data/cases.json` içinde düzelt. Haberi son 7 gündeyse silmek yetmez, geri gelir; `scripts/cases.mjs` içindeki kuralı düzelt.

```bash
node --test
node scripts/update.mjs
npx serve .
```

Kişi adları kaydedilmez. Yazı tipi: Barlow Condensed (OFL).
