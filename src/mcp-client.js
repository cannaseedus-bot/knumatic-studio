import { STUDIO_CONFIG } from "./config.js";

// Thin wrapper around mcp.kuhul.dev/mcp for the Workflow Studio.
// Phase 1: HTTP JSON-RPC calls to the hosted MCP gateway.
// Phase 2: Local MCP server proxy (localhost:7620/proxy) — coming soon.

async function call(method, params = {}) {
  const res = await fetch(STUDIO_CONFIG.mcpUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(STUDIO_CONFIG.apiToken ? { Authorization: `Bearer ${STUDIO_CONFIG.apiToken}` } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
  });
  if (!res.ok) throw new Error(`MCP ${method} → HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "MCP error");
  return data.result;
}

// ── Skill registry ────────────────────────────────────────────────────────

export async function listSkills() {
  return call("skills/list");
}

export async function getSkill(id) {
  return call("skills/get", { id });
}

export async function publishSkill(skill) {
  return call("skills/publish", { skill });
}

// ── Agent registry ────────────────────────────────────────────────────────

export async function listAgents() {
  return call("agents/list");
}

export async function runAgent(agentId, input) {
  return call("agents/run", { agentId, input });
}

// ── Bot catalog ───────────────────────────────────────────────────────────

export async function listBots() {
  return call("bots/list");
}

export async function installBot(botId) {
  return call("bots/install", { botId });
}

// ── Daemon health ─────────────────────────────────────────────────────────

export async function pingDaemon() {
  try {
    const res = await fetch(`${STUDIO_CONFIG.daemonUrl}/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok ? "online" : "error";
  } catch {
    return "offline";
  }
}
