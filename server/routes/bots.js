import express from "express";

const router = express.Router();
const registry = new Map();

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
