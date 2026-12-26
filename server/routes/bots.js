import express from "express";

const router = express.Router();
const registry = new Map();

// ── Phase bots seeded at startup ──────────────────────────────────────────
const PHASE_BOTS = [
  { id: "phase-pop",  name: "Pop",   phase: "Pop",  pulse: "Pulse",  description: "Classification entry — pattern recognition and category assignment.", source: "builtin" },
  { id: "phase-wo",   name: "Wo",    phase: "Wo",   pulse: "Rise",   description: "Setup binding — expectation establishment and context anchoring.", source: "builtin" },
  { id: "phase-yax",  name: "Yax",   phase: "Yax",  pulse: "Shift",  description: "Derivation and crystallization — analogical structure extraction.", source: "builtin" },
  { id: "phase-sek",  name: "Sek",   phase: "Sek",  pulse: "Warp",   description: "Analogy collapse — incongruity resolution and frame closure.", source: "builtin" },
  { id: "phase-chen", name: "Ch'en", phase: "Ch'en",pulse: "Lock",   description: "Evidence verification — assertion gate and state confirmation.", source: "builtin" },
  { id: "phase-xul",  name: "Xul",   phase: "Xul",  pulse: "Resolve",description: "Emission and output — final resolve and response generation.", source: "builtin" },
];

for (const bot of PHASE_BOTS) {
  registry.set(bot.id, { ...bot, created_at: Date.now() });
}

router.get("/", (_req, res) => {
  res.json({ bots: [...registry.values()] });
});

router.post("/", (req, res) => {
  const bot = req.body;
  if (!bot?.id) return res.status(400).json({ error: "bot.id required" });
  registry.set(bot.id, { ...bot, source: bot.source || "local", created_at: Date.now() });
  res.status(201).json({ bot: registry.get(bot.id) });
});

router.get("/:id", (req, res) => {
  const bot = registry.get(req.params.id);
  if (!bot) return res.status(404).json({ error: "not_found" });
  res.json({ bot });
});

router.post("/:id/publish", (req, res) => {
  const bot = registry.get(req.params.id);
  if (!bot) return res.status(404).json({ error: "not_found" });
  registry.set(bot.id, { ...bot, published: true, published_at: Date.now() });
  res.json({ bot: registry.get(bot.id), status: "published" });
});

router.delete("/:id", (req, res) => {
  registry.delete(req.params.id);
  res.json({ deleted: req.params.id });
});

export default router;
