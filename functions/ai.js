// Cloudflare Pages Function: /ai
// Set secret in Pages → Settings → Environment variables:
//   GROQ_API_KEY = (your key — never put it in this file)

export async function onRequest(context) {
  const req = context.request;

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: cors(),
    });
  }

  if (req.method !== "POST") {
    return json({ error: "POST only" }, 405);
  }

  const key = context.env.GROQ_API_KEY;
  if (!key) {
    return json(
      { error: "GROQ_API_KEY not configured on the server" },
      500
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const query = (body.query || body.q || "").toString().trim();
  if (!query || query.length > 500) {
    return json({ error: "Missing or too long query" }, 400);
  }

  try {
    const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.3,
        max_tokens: 600,
        messages: [
          {
            role: "system",
            content:
              "You are JARVIS, a concise helpful search assistant for Forge Search. Answer the user's query in 2–5 short paragraphs. Prefer facts. If uncertain, say so. No markdown headings. Plain text only.",
          },
          { role: "user", content: query },
        ],
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      return json(
        { error: "Groq error", status: resp.status, detail: errText.slice(0, 300) },
        502
      );
    }

    const data = await resp.json();
    const answer =
      data?.choices?.[0]?.message?.content?.trim() || "No answer generated.";

    return json({ answer, model: data.model || "groq" });
  } catch (e) {
    return json({ error: "Upstream failed", message: String(e) }, 502);
  }
}

function cors() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...cors(),
      "Cache-Control": "no-store",
    },
  });
}
