const SEARXNG = "https://forge-search-8e6r.onrender.com";

export async function onRequest(context) {
  const req = context.request;

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "*",
      },
    });
  }

  const url = new URL(req.url);
  const upstream = new URL("/search", SEARXNG);
  upstream.search = url.search;

  try {
    const resp = await fetch(upstream.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "ForgeSearchProxy/1.0",
      },
    });

    const headers = new Headers(resp.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Cache-Control", "no-store");
    headers.delete("content-encoding");

    return new Response(resp.body, { status: resp.status, headers });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: "Upstream failed", message: String(e) }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
}
