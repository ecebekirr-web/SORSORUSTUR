// netlify/functions/analyze.js
// sorsorustur.com - Çift modlu AI ürün araştırma ve karşılaştırma fonksiyonu

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  try {
    const { query, mode = "auto", exclude = [] } = JSON.parse(event.body || "{}");
    if (!query || !query.trim()) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Arama terimi gerekli." }) };
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: "GEMINI_API_KEY tanımlı değil." }) };
    }

    const excludeText = exclude.length > 0
      ? `Şu modelleri KESİNLİKLE tekrar listeleme: ${exclude.join(", ")}.`
      : "";

    const prompt = `
Sen Türkiye pazarı için tarafsız ürün araştırma platformu sorsorustur.com'un yapay zekâ asistanısın.
Kullanıcı sorgusu: "${query}"
İstenen mod: "${mode}" (auto ise genel kategori aramalarında 'list', tek bir model/marka aramasında 'detail' döndür)
${excludeText}

Yanıtını SADECE geçerli bir JSON olarak ver. Açıklama veya markdown bloğu ekleme.

Eğer mod 'list' ise:
{
  "type": "list",
  "category": "Kategori Adı",
  "summary": "Kısa piyasa özeti",
  "items": [
    {
      "brand": "Marka",
      "model": "Model Adı",
      "segment": "Fiyat/Performans | Orta Segment | Üst Segment",
      "priceRange": "Örn: 12.000 - 15.000 TL",
      "score": 4.7,
      "pros": ["Artı 1", "Artı 2"],
      "cons": ["Eksi 1"],
      "verdict": "Tek cümlelik özet"
    }
  ]
}
(list modunda en az 10 farklı marka/model üret.)

Eğer mod 'detail' ise:
{
  "type": "detail",
  "brand": "Marka",
  "model": "Model Adı",
  "priceRange": "Örn: 12.000 - 15.000 TL",
  "score": 4.6,
  "pros": ["Artı 1", "Artı 2", "Artı 3"],
  "cons": ["Eksi 1", "Eksi 2"],
  "chronicIssues": "Varsa kronik sorun uyarısı",
  "whoShouldBuy": "Kimler almalı",
  "whoShouldAvoid": "Kimler uzak durmalı"
}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json"
          }
        })
      }
    );

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(text);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(parsed)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Analiz sırasında hata oluştu.", detail: err.message })
    };
  }
};
