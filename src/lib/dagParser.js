// Parses the JsonML key-grammar JSONL files into canvas nodes + edges.
// Supports @class, @term, @domain, @category records and all predicate edge types.

const PREDICATES = ["@is_a", "@lives_in", "@performs", "@has_attribute", "@causes", "@before", "@precedes"];

function parseJSONL(text) {
  return text.trim().split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
}

const C6_ORDER = ["Pop", "Wo", "Yax", "Sek", "Chen", "Xul"];

// --- Layout ---

function layoutGeneral(nodes, edges) {
  const classes   = nodes.filter((n) => n.dagType === "class" || n.dagType === "domain");
  const terms     = nodes.filter((n) => n.dagType === "term");
  const cats      = nodes.filter((n) => n.dagType === "category");

  // Classes: top row
  const colW = 220;
  classes.forEach((n, i) => { n.x = 60 + i * colW; n.y = 60; });

  // Terms: group by is_a, place below their class
  const byClass = {};
  for (const t of terms) {
    const key = t.meta?.isA || "other";
    if (!byClass[key]) byClass[key] = [];
    byClass[key].push(t);
  }

  let tx = 60;
  for (const cls of classes) {
    const children = byClass[cls.name] || [];
    children.forEach((t, i) => { t.x = tx + i * colW; t.y = cls.y + 200; });
    tx += Math.max(children.length, 1) * colW;
  }
  (byClass.other || []).forEach((t, i) => { t.x = 60 + i * colW; t.y = 300; });

  // Categories: below
  cats.forEach((n, i) => { n.x = 60 + i * 300; n.y = 520; });
}

function layoutPhaseWheel(nodes) {
  const phases = nodes.filter((n) => n.meta?.isA === "PHASE" || n.dagType === "phase");
  const cls    = nodes.find((n) => n.name === "PHASE" && n.dagType === "class");
  const cx = 500, cy = 320, r = 220;

  phases.forEach((n) => {
    const idx = C6_ORDER.indexOf(n.name);
    if (idx === -1) return;
    const angle = (idx / C6_ORDER.length) * 2 * Math.PI - Math.PI / 2;
    n.x = cx + r * Math.cos(angle) - 96;
    n.y = cy + r * Math.sin(angle) - 36;
  });

  if (cls) { cls.x = cx - 96; cls.y = cy - 36; }
}

// --- Parser ---

export function parseGrammarToDAG(text) {
  const lines = parseJSONL(text);
  const nodes = [];
  const edges = [];
  let seq = 0;
  const idMap = {}; // name → nodeId

  // --- First pass: nodes ---
  for (const line of lines) {
    if (line["@class"]) {
      const c = line["@class"];
      const id = `cls-${c.name.toLowerCase()}-${seq++}`;
      idMap[c.name] = id;
      nodes.push({
        id, type: "class", dagType: "class",
        name: c.name,
        x: 0, y: 0, sandboxed: false,
        meta: { subtypes: c.subtypes || [], domain: c.domain, layer: c.layer, note: c.note },
      });
    } else if (line["@term"]) {
      const t = line["@term"];
      const id = `term-${t.name}-${seq++}`;
      idMap[t.name] = id;
      const isPhase = t.is_a === "PHASE";
      nodes.push({
        id, type: isPhase ? "phase" : "term", dagType: isPhase ? "phase" : "term",
        name: t.name,
        phase: isPhase ? t.name : undefined,
        x: 0, y: 0, sandboxed: false,
        meta: { isA: t.is_a, role: t.role, governs: t.governs, layer: t.layer, note: t.note },
      });
    } else if (line["@domain"]) {
      const d = line["@domain"];
      const id = `domain-${d.id}-${seq++}`;
      idMap[d.id] = id;
      nodes.push({
        id, type: "domain", dagType: "domain",
        name: d.id,
        x: 0, y: 0, sandboxed: false,
        meta: { cycleBound: d.cycle_bound, status: d.status, note: d.note },
      });
    } else if (line["@category"]) {
      const cat = line["@category"];
      const id = `cat-${seq++}`;
      nodes.push({
        id, type: "category", dagType: "category",
        name: cat["@pattern"] || `Category ${seq}`,
        x: 0, y: 0, sandboxed: false,
        meta: { layer: cat.layer, note: cat.note },
      });
    }
  }

  // --- Second pass: edges ---
  for (const line of lines) {
    for (const pred of PREDICATES) {
      if (!line[pred]) continue;
      const e = line[pred];
      const fromId = idMap[e.subject];
      const toId   = idMap[e.object];
      if (!fromId || !toId) continue;
      edges.push({
        id: `edge-${seq++}`,
        from: fromId,
        to:   toId,
        label: pred.slice(1),   // strip @
        weight: e.weight ?? 0.5,
        layer: e.layer,
      });
    }
  }

  // --- Layout ---
  const isPhaseGraph = nodes.filter((n) => n.meta?.isA === "PHASE").length >= 4;
  if (isPhaseGraph) {
    layoutPhaseWheel(nodes);
    // Any non-phase nodes below
    nodes.filter((n) => n.meta?.isA !== "PHASE" && n.name !== "PHASE").forEach((n, i) => {
      if (!n.x) { n.x = 60 + i * 220; n.y = 600; }
    });
  } else {
    layoutGeneral(nodes, edges);
  }

  return { nodes, edges };
}

export const DAG_GRAMMARS = [
  { id: "dag-nodes",  label: "Nodes",    file: "/grammar/dag-nodes.jsonl",  desc: "@class taxonomy + @term instances (Alice example)"    },
  { id: "dag-edges",  label: "Edges",    file: "/grammar/dag-edges.jsonl",  desc: "Predicate triples: @is_a, @performs, @causes, @before" },
  { id: "dag-graph",  label: "Graph",    file: "/grammar/dag-graph.jsonl",  desc: "@domain declaration + 3 traversal pattern categories"  },
  { id: "dag-phases", label: "Phases",   file: "/grammar/dag-phases.jsonl", desc: "K'UHUL C6 phase wheel as a queryable graph"            },
];
