import express from "express";
import cors from "cors";
import { createServer } from "http";
import skillsRouter from "./routes/skills.js";
import agentsRouter from "./routes/agents.js";
import botsRouter from "./routes/bots.js";
import { mcpProxy } from "./mcp-proxy.js";
import { daemonBridge } from "./daemon-bridge.js";

const BASE_PORT = Number(process.env.SERVER_PORT) || 7621;

const app = express();
app.use(express.json());

// ── Health ────────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({
    service: "knumatic-studio-server",
    version: "0.1.0",
    status: "online",
    daemon: `http://localhost:${process.env.DAEMON_PORT || 9032}`,
    mcp: process.env.MCP_URL || "https://mcp.kuhul.dev/mcp",
    ts: Date.now(),
  });
});

// ── API routes ────────────────────────────────────────────────────────────
app.use("/api/skills",  skillsRouter);
app.use("/api/agents",  agentsRouter);
app.use("/api/bots",    botsRouter);

// Accept requests from any port Vite may have bumped to (7620-7625)
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || /^http:\/\/(localhost|127\.0\.0\.1):(762[0-9])$/.test(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  },
}));

// ── MCP proxy — forwards browser calls to mcp.kuhul.dev/mcp ──────────────
app.post("/api/mcp",    mcpProxy);
app.post("/api/mcp/*",  mcpProxy);

// ── Daemon bridge — forwards calls to KNUMATIC Daemon on 9032 ────────────
app.post("/api/daemon", daemonBridge);
app.get("/api/daemon/health", async (_req, res) => {
  const url = `http://localhost:${process.env.DAEMON_PORT || 9032}/health`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2000) });
    res.json(await r.json());
  } catch {
    res.status(503).json({ status: "offline", daemon: url });
  }
});

function listen(port) {
  const server = createServer(app);
  server.once("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`  Port ${port} in use — trying ${port + 1}`);
      server.close();
      listen(port + 1);
    } else {
      console.error("Server error:", err.message);
      process.exit(1);
    }
  });
  server.listen(port, () => {
    console.log(`KNUMATIC Studio server: http://localhost:${port}`);
    console.log(`  Daemon:  http://localhost:${process.env.DAEMON_PORT || 9032}`);
    console.log(`  MCP:     ${process.env.MCP_URL || "https://mcp.kuhul.dev/mcp"}`);
    console.log(`  CORS:    localhost:7620-7629 allowed`);
  });
}
listen(BASE_PORT);
