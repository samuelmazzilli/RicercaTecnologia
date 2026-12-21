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

  const { model = "gemini-3.5-flash-lite", payload = {}, stream = false } = req.body || {};
  const action = stream ? "streamGenerateContent?alt=sse" : "generateContent";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:${action}`;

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

      if (!response.ok) {
        lastStatus = response.status;
        lastData = await response.json().catch(() => ({ error: { message: `HTTP ${response.status}` } }));
        continue;
      }

      if (stream) {
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "Connection": "keep-alive"
        });

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(decoder.decode(value, { stream: true }));
        }
        return res.end();
      }

      const data = await response.json();
      return res.status(200).json(data);
    } catch (err) {
      lastData = { error: { message: err.message } };
    }
  }

  return res.status(lastStatus).json(lastData);
}
