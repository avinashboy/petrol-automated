// Cloudflare Pages Function: proxies OpenRouter API
// The browser POSTs to /api/ocr, this function adds the secret key
// and forwards the request to OpenRouter.

export async function onRequestPost(context) {
  try {
    // The model is set only in Cloudflare (Settings > Variables and Secrets),
    // so it can be changed without touching the code.
    const model = (context.env.OPENROUTER_MODEL || "").trim();
    if (!model) {
      return new Response(
        JSON.stringify({
          error: { message: "OPENROUTER_MODEL is not configured in Cloudflare" },
        }),
        { status: 501, headers: { "Content-Type": "application/json" } }
      );
    }

    // Read the body sent from the browser
    const body = await context.request.json();

    // Get the domain the browser is on (e.g., "https://petrol-record.pages.dev")
    const origin = context.request.headers.get("origin") 
                || context.request.headers.get("referer") 
                || "https://your-app.pages.dev";

    // Forward the request to OpenRouter with the secret key
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          // Secret key comes from Cloudflare environment, never sent to browser
          Authorization: `Bearer ${context.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": origin,
          "X-Title": "Petrol Record - AI OCR",
        },
        // Server-side model always wins over anything the browser sends
        body: JSON.stringify({ ...body, model }),
      }
    );

    // Pass the response back to the browser as-is
    const data = await response.text();
    return new Response(data, {
      status: response.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: { message: err.message || "Proxy error" } }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
