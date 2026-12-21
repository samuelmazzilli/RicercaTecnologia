export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Metodo non consentito" } });
  }

  const keys = [process.env.GEMINI_KEY_1, process.env.GEMINI_KEY_2].filter(Boolean);
  if (!keys.length) {
    return res.status(500).json({
      error: { message: "Chiavi GEMINI_KEY_1 / GEMINI_KEY_2 mancanti su Vercel." }
    });
  }

  const { model = "gemini-3.5-flash-lite", payload = {} } = req.body || {};
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  let lastStatus = 500;
  let lastData = { error: { message: "Errore sconosciuto" } };

  for (const apiKey of keys) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok) {
        return res.status(200).json(data);
      }

      lastStatus = response.status;
      lastData = data;
    } catch (err) {
      lastData = { error: { message: err.message } };
    }
  }

  return res.status(lastStatus).json(lastData);
}
