export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Metodo non consentito" }) };
  }

  // Legge le chiavi salvate in sicurezza su Netlify
  const keys = [process.env.GEMINI_KEY_1, process.env.GEMINI_KEY_2].filter(Boolean);
  if (!keys.length) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: { message: "Chiavi GEMINI_KEY_1 / GEMINI_KEY_2 mancanti su Netlify." } })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: { message: "JSON non valido" } }) };
  }

  const model = body.model || "gemini-3.5-flash-lite";
  const payload = body.payload || {};
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  let lastStatus = 500;
  let lastData = { error: { message: "Errore sconosciuto" } };

  for (const apiKey of keys) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        return {
          statusCode: 200,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        };
      }

      lastStatus = res.status;
      lastData = data;
    } catch (err) {
      lastData = { error: { message: err.message } };
    }
  }

  return {
    statusCode: lastStatus,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lastData)
  };
}
