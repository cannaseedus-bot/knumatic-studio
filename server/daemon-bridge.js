const DAEMON_URL = `http://localhost:${process.env.DAEMON_PORT || 9032}`;

// Bridge to the KNUMATIC Daemon running locally on port 9032.
// Accepts the same JSONL op format the daemon uses natively.
export async function daemonBridge(req, res) {
  try {
    const r = await fetch(DAEMON_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(10000),
    });
    res.status(r.status).json(await r.json());
  } catch (err) {
    res.status(503).json({ error: "daemon_offline", message: err.message, daemon: DAEMON_URL });
  }
}
