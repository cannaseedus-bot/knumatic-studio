import express from "express";

const router = express.Router();
const registry = new Map();

router.get("/", (_req, res) => {
  res.json({ agents: [...registry.values()] });
});

router.post("/", (req, res) => {
  const agent = req.body;
  if (!agent?.id) return res.status(400).json({ error: "agent.id required" });
  registry.set(agent.id, { ...agent, phase: agent.phase || "Pop", created_at: Date.now() });
  res.status(201).json({ agent: registry.get(agent.id) });
});

router.get("/:id", (req, res) => {
  const agent = registry.get(req.params.id);
  if (!agent) return res.status(404).json({ error: "not_found" });
  res.json({ agent });
});

router.post("/:id/run", async (req, res) => {
  const agent = registry.get(req.params.id);
  if (!agent) return res.status(404).json({ error: "not_found" });

  // Forward to MCP gateway if the agent has an mcp_route, otherwise echo
  if (agent.mcp_route) {
    const MCP_URL = process.env.MCP_URL || "https://mcp.kuhul.dev/mcp";
    try {
      const r = await fetch(MCP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "agents/run", params: { agentId: agent.id, input: req.body } }),
        signal: AbortSignal.timeout(15000),
      });
      return res.json(await r.json());
    } catch (err) {
      return res.status(502).json({ error: "mcp_error", message: err.message });
    }
  }

  res.json({ result: `Agent '${agent.id}' executed locally`, phase: agent.phase, input: req.body });
});

router.delete("/:id", (req, res) => {
  registry.delete(req.params.id);
  res.json({ deleted: req.params.id });
});

export default router;
