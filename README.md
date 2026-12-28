# sorsorustur.com - Backend ve Otomasyon Başlangıç Paketi

Bu paket, `sorsorustur.com` için 3 aşamalı canlı mimarinin hazır kodlarını içerir:

1. **Aşama 1 (`netlify/functions/analyze.js`):**
   - Gemini API'ye bağlanıp çift modlu (`list` / `detail`) performans analizi üretir.
   - API anahtarını Netlify Environment Variables (`GEMINI_API_KEY`) içinde güvenle saklar.

2. **Aşama 2 & 3 (`database/schema.sql` & `scripts/xml_importer.js`):**
   - Affiliate ağlarından (ReklamAction, GelirOrtakları vb.) alınan XML ürün linklerini okur.
   - Ürünleri barkod (`ean`) üzerinden Supabase/PostgreSQL veritabanında eşleştirir ve güncel fiyatları `store_offers` tablosuna yazar.

## Hızlı Kurulum
1. `npm install`
2. `.env.example` dosyasını `.env` olarak kopyalayıp kendi anahtarlarınızı girin.
3. Supabase SQL Editor'de `database/schema.sql` dosyasını çalıştırın.
4. XML beslemesini çalıştırmak için: `npm run import:xml`
