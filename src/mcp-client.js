import { STUDIO_CONFIG } from "./config.js";

// Routes:
//   Local Express server available (port 7621) → use /api/* routes directly
//   Otherwise → fall back to mcp.kuhul.dev/mcp
const SERVER_BASE = "http://localhost:7621";

async function localGet(path) {
  const res = await fetch(`${SERVER_BASE}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Studio server ${path} → HTTP ${res.status}`);
  return res.json();
}

async function localPost(path, body) {
  const res = await fetch(`${SERVER_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Studio server ${path} → HTTP ${res.status}`);
  return res.json();
}

async function mcpCall(method, params = {}) {
  const res = await fetch(`${SERVER_BASE}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`MCP ${method} → HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "MCP error");
  return data.result;
}

// ── Skill registry (local Express server → /api/skills) ──────────────────

export async function listSkills() {
  try { return localGet("/api/skills").then(d => d.skills || []); }
  catch { return mcpCall("skills/list"); }
}

export async function getSkill(id) {
  try { return localGet(`/api/skills/${id}`).then(d => d.skill); }
  catch { return mcpCall("skills/get", { id }); }
}

export async function publishSkill(skill) {
  return localPost("/api/skills", skill);
}

export async function deleteSkill(id) {
  const res = await fetch(`${SERVER_BASE}/api/skills/${id}`, { method: "DELETE" });
  return res.json();
}

// ── Agent registry (local Express server → /api/agents) ──────────────────

export async function listAgents() {
  try { return localGet("/api/agents").then(d => d.agents || []); }
  catch { return mcpCall("agents/list"); }
}

export async function createAgent(agent) {
  return localPost("/api/agents", agent);
}

export async function runAgent(agentId, input) {
  return localPost(`/api/agents/${agentId}/run`, input);
}

// ── Bot catalog (local Express server → /api/bots) ────────────────────────

export async function listBots() {
  try { return localGet("/api/bots").then(d => d.bots || []); }
  catch { return mcpCall("bots/list"); }
}

export async function createBot(bot) {
  return localPost("/api/bots", bot);
}

export async function publishBot(botId) {
  return localPost(`/api/bots/${botId}/publish`, {});
}

// ── Daemon health (via Express bridge → localhost:9032) ───────────────────

export async function pingDaemon() {
  try {
    const res = await fetch(`${SERVER_BASE}/api/daemon/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok ? "online" : "error";
  } catch {
    // Fall back to direct daemon ping
    try {
      const r = await fetch(`${STUDIO_CONFIG.daemonUrl}/health`, { signal: AbortSignal.timeout(2000) });
      return r.ok ? "online" : "error";
    } catch {
      return "offline";
    }
  }
}

// ── Daemon chat (send a natural-language command to knumatic-daemon) ──────

export async function chatDaemon(text) {
  return localPost("/api/daemon", {
    kind: "micronaut.request.v1",
    op: "chat.generate",
    payload: { raw: text, flat: { prompt: text } },
  });
}
