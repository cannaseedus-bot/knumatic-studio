// Parses JsonML key-grammar JSONL files into canvas nodes + edges.
// Supports @class, @term, @domain, @category, @tool, @aiml records and all predicate edge types.

const PREDICATES = [
  "@is_a", "@lives_in", "@performs", "@has_attribute",
  "@causes", "@before", "@precedes",
  "@requires", "@produces", "@related_to",
];

function parseJSONL(text) {
  return text.trim().split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
}

const C6_ORDER = ["Pop", "Wo", "Yax", "Sek", "Chen", "Xul"];

// --- Layout ---

function layoutGeneral(nodes, edges) {
  const classes   = nodes.filter((n) => n.dagType === "class" || n.dagType === "domain");
  const terms     = nodes.filter((n) => n.dagType === "term");
  const cats      = nodes.filter((n) => n.dagType === "category");

  const colW = 220;
  classes.forEach((n, i) => { n.x = 60 + i * colW; n.y = 60; });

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

function layoutToolGrid(nodes) {
  const byKind = {};
  for (const n of nodes) {
    const k = n.meta?.kind || "other";
    if (!byKind[k]) byKind[k] = [];
    byKind[k].push(n);
  }
  let col = 0;
  for (const [, group] of Object.entries(byKind)) {
    group.forEach((n, i) => { n.x = 60 + col * 220; n.y = 60 + i * 160; });
    col++;
  }
}

function layoutAimlList(nodes) {
  const byPhase = {};
  for (const n of nodes) {
    const p = n.meta?.phase || "other";
    if (!byPhase[p]) byPhase[p] = [];
    byPhase[p].push(n);
  }
  const phaseOrder = ["Pop", "Wo", "Yax", "Sek", "Chen", "Xul", "other"];
  let col = 0;
  for (const p of phaseOrder) {
    const group = byPhase[p] || [];
    if (!group.length) continue;
    group.forEach((n, i) => { n.x = 60 + col * 220; n.y = 60 + i * 140; });
    col++;
  }
}

// --- Parser ---

export function parseGrammarToDAG(text) {
  const lines = parseJSONL(text);
  const nodes = [];
  const edges = [];
  let seq = 0;
  const idMap = {};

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
    } else if (line["@tool"]) {
      const t = line["@tool"];
      const id = `mcp-${t.id}-${seq++}`;
      idMap[t.id] = id;
      nodes.push({
        id, type: "mcp", dagType: "tool",
        name: t.label || t.id,
        x: 0, y: 0, sandboxed: false,
        meta: { kind: t.kind, route: t.route, phase: t.phase, input: t.input, output: t.output, note: t.note },
      });
    } else if (line["@aiml"]) {
      const a = line["@aiml"];
      const id = `aiml-${a.id}-${seq++}`;
      nodes.push({
        id, type: "aiml", dagType: "aiml",
        name: a.pattern,
        phase: a.phase,
        x: 0, y: 0, sandboxed: false,
        meta: { phase: a.phase, template: a.template, ops: a.ops || [], note: a.note },
      });
    } else if (line.schema === "knumatic.grammar.example.v1") {
      const id = `ex-${line.id || seq}-${seq++}`;
      nodes.push({
        id, type: "term", dagType: "term",
        name: line.input || line.id,
        x: 0, y: 0, sandboxed: false,
        meta: {
          isA: line.domain || "example",
          role: line.tool || line.note?.slice(0, 60),
          note: line.note,
          layer: "example",
        },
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
        label: pred.slice(1),
        weight: e.weight ?? 0.5,
        layer: e.layer,
      });
    }
  }

  // --- Layout ---
  const isPhaseGraph = nodes.filter((n) => n.meta?.isA === "PHASE").length >= 4;
  const isToolGraph  = nodes.some((n) => n.dagType === "tool");
  const isAimlGraph  = nodes.some((n) => n.dagType === "aiml");

  if (isPhaseGraph) {
    layoutPhaseWheel(nodes);
    nodes.filter((n) => n.meta?.isA !== "PHASE" && n.name !== "PHASE").forEach((n, i) => {
      if (!n.x) { n.x = 60 + i * 220; n.y = 600; }
    });
  } else if (isToolGraph) {
    layoutToolGrid(nodes);
  } else if (isAimlGraph) {
    layoutAimlList(nodes);
  } else {
    layoutGeneral(nodes, edges);
  }

  return { nodes, edges };
}

export const DAG_GRAMMARS = [
  { id: "dag-nodes",         label: "Nodes",           file: "/grammar/dag-nodes.jsonl",         desc: "@class taxonomy + @term instances (Alice example)"             },
  { id: "dag-edges",         label: "Edges",           file: "/grammar/dag-edges.jsonl",         desc: "Predicate triples: @is_a, @performs, @causes, @before"          },
  { id: "dag-graph",         label: "Graph",           file: "/grammar/dag-graph.jsonl",         desc: "@domain declaration + 3 traversal pattern categories"           },
  { id: "dag-phases",        label: "Phases",          file: "/grammar/dag-phases.jsonl",        desc: "K'UHUL C6 phase wheel as a queryable graph"                     },
  { id: "math",              label: "Math",            file: "/grammar/math.jsonl",              desc: "Math domain: @class theorem types + @category solve patterns"   },
  { id: "semantic-manifold", label: "Manifold",        file: "/grammar/semantic-manifold.jsonl", desc: "Semantic manifold: LOCATION/CONCEPT disambiguation grammar"      },
  { id: "research-loop",     label: "Research Loop",   file: "/grammar/research-loop.jsonl",     desc: "Multi-source research bot: grammar/corpus/gemma3 sources"       },
  { id: "storyboard",        label: "Storyboard",      file: "/grammar/storyboard.jsonl",        desc: "SVG3D camera directives: cut/pan/zoom/focus/reel + frame types" },
  { id: "graph-examples",    label: "Graph Examples",  file: "/grammar/graph-examples.jsonl",    desc: "graph.shortest_path / entropy working examples (ex-01..12)"    },
  { id: "math-examples",     label: "Math Examples",   file: "/grammar/math-examples.jsonl",     desc: "math.parse/evaluate/derive/solve working examples (mt-p-01..)" },
  { id: "mcp-tools",         label: "MCP Tools",       file: "/grammar/mcp-tools.jsonl",         desc: "@tool nodes: ccc4/vector/scorer/scxq2/gemma MCP API routes"     },
  { id: "aiml-rules",        label: "AIML Rules",      file: "/grammar/aiml-rules.jsonl",        desc: "@aiml categories from pop/wo/sek/chen/xul phase grammars"       },
];
