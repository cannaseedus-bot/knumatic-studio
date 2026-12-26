const MCP_URL = process.env.MCP_URL || "https://mcp.kuhul.dev/mcp";
const API_TOKEN = process.env.VITE_KNUMATIC_TOKEN || "";

// Transparent proxy: forwards the browser's JSON-RPC body straight to
// mcp.kuhul.dev/mcp and streams the response back. Adds auth header if token is set.
export async function mcpProxy(req, res) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (API_TOKEN) headers["Authorization"] = `Bearer ${API_TOKEN}`;

    const upstream = await fetch(MCP_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(15000),
    });

    res.status(upstream.status);
    for (const [k, v] of upstream.headers) {
      if (["content-type", "x-request-id"].includes(k.toLowerCase())) res.setHeader(k, v);
    }
    const data = await upstream.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: "mcp_proxy_error", message: err.message });
  }
}
