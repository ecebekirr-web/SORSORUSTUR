// scripts/xml_importer.js
// Affiliate ağından (ReklamAction, GelirOrtakları vb.) XML ürün beslemesini çekip Supabase'e yazar.
require("dotenv").config();
const { XMLParser } = require("fast-xml-parser");
const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const XML_URL = process.env.AFFILIATE_XML_URL;
const STORE_NAME = process.env.AFFILIATE_STORE_NAME || "Trendyol";

async function runImport() {
  if (!XML_URL) {
    throw new Error("AFFILIATE_XML_URL .env dosyasında tanımlı değil.");
  }

  console.log(`[1/3] XML indiriliyor: ${XML_URL}`);
  const res = await fetch(XML_URL);
  if (!res.ok) throw new Error(`XML indirilemedi: HTTP ${res.status}`);
  const xmlText = await res.text();

  console.log("[2/3] XML ayrıştırılıyor...");
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xmlText);

  // Not: Her affiliate ağının XML etiketleri farklı olabilir (products.product, items.item vb.)
  const rawItems = parsed?.products?.product || parsed?.items?.item || [];
  const items = Array.isArray(rawItems) ? rawItems : [rawItems];
  console.log(`Toplam ${items.length} ürün bulundu.`);

  console.log("[3/3] Veritabanına eşleştirilerek yazılıyor...");
  let synced = 0;

  for (const item of items) {
    const ean = String(item.barcode || item.ean || item.gtin || "").trim();
    const brand = String(item.brand || "Diğer").trim();
    const modelName = String(item.name || item.title || "").trim();
    const category = String(item.category || "Genel").trim();
    const price = parseFloat(String(item.price || "0").replace(",", "."));
    const affiliateUrl = String(item.url || item.link || "").trim();
    const inStock = String(item.stock ?? "1") !== "0";

    if (!modelName || !price || !affiliateUrl) continue;

    // 1. Ürünü EAN veya marka+model ile ekle/güncelle
    const { data: prod, error: prodErr } = await supabase
      .from("products")
      .upsert(
        {
          ean: ean || null,
          brand,
          model_name: modelName,
          category,
          updated_at: new Date().toISOString()
        },
        { onConflict: "ean" }
      )
      .select("id")
      .single();

    if (prodErr || !prod) continue;

    // 2. Mağaza fiyat teklifini güncelle
    await supabase.from("store_offers").upsert(
      {
        product_id: prod.id,
        store_name: STORE_NAME,
        price,
        in_stock: inStock,
        affiliate_url: affiliateUrl,
        last_synced_at: new Date().toISOString()
      },
      { onConflict: "product_id,store_name" }
    );

    synced++;
  }

  console.log(`Tamamlandı! ${synced} ürün/fiyat güncellendi.`);
}

runImport().catch((err) => {
  console.error("Hata:", err);
  process.exit(1);
});
