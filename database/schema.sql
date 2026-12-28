-- database/schema.sql
-- sorsorustur.com - Barkod (EAN) eşleştirmeli çoklu mağaza fiyat & performans veritabanı

CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  ean VARCHAR(32) UNIQUE,               -- Barkod / GTIN (farklı mağazalardaki aynı ürünü eşleştirmek için)
  brand VARCHAR(120) NOT NULL,
  model_name VARCHAR(255) NOT NULL,
  category VARCHAR(120),
  ai_score NUMERIC(2,1),                -- 5 üzerinden performans skoru
  ai_summary TEXT,
  ai_pros JSONB DEFAULT '[]'::jsonb,
  ai_cons JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS store_offers (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT REFERENCES products(id) ON DELETE CASCADE,
  store_name VARCHAR(80) NOT NULL,      -- Trendyol, Hepsiburada, Amazon.com.tr, n11 vb.
  store_sku VARCHAR(120),
  price NUMERIC(12,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'TRY',
  in_stock BOOLEAN DEFAULT TRUE,
  affiliate_url TEXT NOT NULL,
  last_synced_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (product_id, store_name)
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_offers_price ON store_offers(price);
