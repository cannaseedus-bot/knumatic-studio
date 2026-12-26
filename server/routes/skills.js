import express from "express";

const router = express.Router();

// In-memory skill registry for Phase 1.
// Phase 2: persist to a SQLite or JSONL file in data/skills.jsonl
const registry = new Map();

router.get("/", (_req, res) => {
  res.json({ skills: [...registry.values()] });
});

router.post("/", (req, res) => {
  const skill = req.body;
  if (!skill?.id) return res.status(400).json({ error: "skill.id required" });
  registry.set(skill.id, { ...skill, created_at: Date.now() });
  res.status(201).json({ skill: registry.get(skill.id) });
});

router.get("/:id", (req, res) => {
  const skill = registry.get(req.params.id);
  if (!skill) return res.status(404).json({ error: "not_found" });
  res.json({ skill });
});

router.delete("/:id", (req, res) => {
  registry.delete(req.params.id);
  res.json({ deleted: req.params.id });
});

export default router;
