# KNUMATIC Grammar Contracts

Grammar files live in `public/grammar/` and are served as static assets. The canvas DAG loader fetches them at runtime via `/grammar/<file>.jsonl`.

---

## File inventory

| File | Kind | Loaded by |
|---|---|---|
| `dag-nodes.jsonl` | `@class` / `@term` taxonomy | DAG panel → "Nodes" |
| `dag-edges.jsonl` | Predicate triples | DAG panel → "Edges" |
| `dag-graph.jsonl` | `@domain` + traversal `@category` patterns | DAG panel → "Graph" |
| `dag-phases.jsonl` | K'UHUL C6 phase wheel as a graph | DAG panel → "Phases" |
| `routes.jsonl` | GML URI route registry | Route picker modal |
| `phase-control.jsonl` | C6 phase-control contracts | Reference / phase-router |

---

## 1 · DAG node schema (`dag-nodes.jsonl`, `dag-edges.jsonl`)

### `@class` — semantic taxonomy entry

```json
{ "@class": {
    "name":     "ENTITY",
    "subtypes": ["PERSON", "PLACE", "OBJECT"],
    "domain":   "semantic_graph",
    "weight":   0.1,
    "layer":    "bigram",
    "note":     "directly perceivable; recognition requires naming only"
} }
```

| Field | Purpose |
|---|---|
| `name` | Unique class identifier (all-caps convention) |
| `subtypes` | Child class names — rendered as `@term` hints |
| `domain` | Graph domain this class belongs to |
| `weight` | Semantic distance cost used by `graph.shortest_path` |
| `layer` | Parsing complexity: `bigram` < `trigram` < `semantic_gram` |

### `@term` — class instance

```json
{ "@term": {
    "name":   "alice",
    "is_a":   "PERSON",
    "domain": "semantic_graph",
    "weight": 0.1,
    "layer":  "bigram",
    "note":   "..."
} }
```

`is_a` names a `@class`. The DAG parser creates an `is_a` edge automatically — no explicit `@is_a` triple is required in the same file.

Terms whose `is_a` equals `"PHASE"` are rendered as **phase nodes** on the canvas and placed in the C6 phase wheel layout.

---

## 2 · Predicate edge types

Edges are declared as top-level JSONL records keyed by predicate name:

```json
{ "@is_a":          { "subject": "alice",   "object": "PERSON",      "weight": 0.1 } }
{ "@lives_in":      { "subject": "alice",   "object": "rabbit_hole", "weight": 0.3 } }
{ "@performs":      { "subject": "alice",   "object": "falling",     "weight": 0.3 } }
{ "@has_attribute": { "subject": "alice",   "object": "curious",     "weight": 0.2 } }
{ "@causes":        { "subject": "falling", "object": "rabbit_hole", "weight": 0.7 } }
{ "@before":        { "subject": "falling", "object": "landing",     "weight": 0.5 } }
{ "@precedes":      { "subject": "Pop",     "object": "Wo",          "weight": 0.1 } }
```

All predicates supported by the parser:

| Predicate | Semantic | Edge colour |
|---|---|---|
| `@is_a` | Subtype / instance membership | indigo `#6366f1` |
| `@lives_in` | Spatial containment | sky `#0ea5e9` |
| `@performs` | Agent–action binding | emerald `#10b981` |
| `@has_attribute` | Quality attribution | amber `#f59e0b` |
| `@causes` | Causal dependency | red `#ef4444` |
| `@before` | Temporal ordering | violet `#a78bfa` |
| `@precedes` | Phase arc (C6 wheel) | cyan `#22d3ee` |

---

## 3 · Graph domain (`dag-graph.jsonl`)

### `@domain` — graph root declaration

```json
{ "@domain": {
    "id":          "semantic_graph",
    "predicates":  ["is_a", "lives_in", "performs", "causes", "before", "has_attribute"],
    "allow":       ["@select", "@uniq", "@for", "@accumulate", "@assert", "@if"],
    "cycle_bound": "finite_array_only",
    "phase_map": {
        "Pop":         "@pattern",
        "Wo":          "bind + @select lookup",
        "Yax":         "join @select",
        "Sek":         "@for + inner @select",
        "Chen_gate":   "@assert",
        "Chen_render": "@text",
        "Xul":         "@accumulate"
    }
} }
```

`cycle_bound: "finite_array_only"` — no unbounded `while`; every loop is bounded by an array produced by `@select` or `@accumulate`.

### `@category` — traversal pattern

Categories declare a named NLP pattern + a phase-annotated template that the JsonML executor walks:

```json
{ "@category": {
    "@pattern": "WHAT IS * DOING",
    "weight": 0.5,
    "layer": "semantic_gram",
    "@template": [
        { "@phase": "Wo",  "@set": { "var": "entity", "value": { "@star": 1 } } },
        { "@phase": "Yax", "@select": [
            { "@performs": { "subject": { "@get": { "var": "entity" } }, "object": "?action" } },
            { "@is_a":     { "subject": "?action", "object": "ACTION" } }
        ], "return": "?action", "bind": "action" },
        { "@assert": { "@uniq": { "@get": { "var": "action" } } } },
        { "@get": { "var": "entity" } }, { "@text": " is doing: " }, { "@get": { "var": "action" } },
        { "@accumulate": { "domain": "semantic_graph", "pattern": "WHAT IS * DOING",
            "entity": { "@get": { "var": "entity" } }, "action": { "@get": { "var": "action" } } } }
    ]
} }
```

Template operators:

| Operator | Phase | Purpose |
|---|---|---|
| `@set` / `@get` | Wo | Variable binding |
| `@select` | Wo / Yax | Graph traversal (one or two-predicate join) |
| `@uniq` | Yax / Chen | Uniqueness guard |
| `@for` | Sek | Bounded loop over an array |
| `@assert` | Chen | Gate — halts template if condition fails |
| `@text` | Chen | Output literal string |
| `@accumulate` | Xul | Append result to history store |
| `@if` / `@then` / `@else` | Wo / Yax / Sek | Conditional branch |
| `@star` | Pop | Wildcard capture from input pattern |
| `@invoke` | Sek | Call an external tool by name |

---

## 4 · K'UHUL C6 phase wheel (`dag-phases.jsonl`)

The six phases as a queryable graph. The DAG parser detects ≥ 4 `is_a: PHASE` terms and switches to circular wheel layout.

| Phase | Role | Governs | Optional |
|---|---|---|---|
| **Pop** | Pattern recognition | `@pattern` matching | No |
| **Wo** | Binding | Input binding, `@select` lookup | No |
| **Yax** | Candidate admission | Two-predicate `@select` join | Yes |
| **Sek** | Computation | `@for` + inner `@select`, `math.evaluate` | No |
| **Chen** | Render gate | `@assert` gate → `@text` render | No |
| **Xul** | History accumulation | `@accumulate` | No |

Yax is optional — when a `@class` admits directly, the execution path shortcuts `Wo → Sek`, bypassing the join step.

Arc weights on `@precedes` edges encode traversal cost: lower = cheaper path. `graph.shortest_path` uses these weights when routing through the phase wheel.

---

## 5 · GML URI route registry (`routes.jsonl`)

Each route declares a URI, HTTP method, REST path, kind, and type signature:

```json
{ "@route": {
    "id":     "tool://graph/select",
    "method": "GET",
    "path":   "/graph/select",
    "kind":   "graph",
    "sig":    { "in": "object", "out": "Term[]" }
} }
```

### Route URI schemes

| Scheme | Kind | Description |
|---|---|---|
| `tool://fs/*` | `fs` | Filesystem access — list, read, stat, write, delete |
| `tool://graph/*` | `graph` | Graph traversal — select, assert, retract, shortest_path, entropy |
| `tool://math/*` | `math` | Math ops — parse, evaluate, assert |
| `tool://ts/*` | `ts` | TypeScript tooling — parse, diagnostics, rename |
| `phase://` | `phase` | Phase execution — run, contract, bots CRUD |
| `llm://model` | `llm` | LLM inference |
| `gemma2://embed` | `gemma2` | Semantic embedding via Gemma2 |
| `runner://` | `runner` | Session replay + plan proposals |
| `gas://` | `runtime` / `compiler` | GAS runtime health + TS compiler capabilities |

These URIs are what the canvas **route picker modal** shows when you drag-connect two nodes. Picking a route labels the edge and sets its colour.

### Canvas colour mapping

| Kind | Colour |
|---|---|
| `graph` | indigo |
| `phase` | cyan |
| `fs` | emerald |
| `llm` | violet |
| `math` | amber |
| `ts` | sky |
| `gemma2` | pink |
| `runner` | rose |
| `runtime` / `compiler` | gray |

---

## 6 · Phase-control contracts (`phase-control.jsonl`)

Contracts for the phase-control router. Format mixes `@domain`, `@phase`, `@operator_pair`, and `@category` records.

### `@phase` — phase capability declaration

```json
{ "@phase": {
    "name": "Pop",
    "role": "detect",
    "ops":  ["gramRead", "synonym_collapse", "manifest_lookup",
             "find_best_pattern_match", "xcfe_condition_check"]
} }
```

`ops` lists the concrete operations the phase executor may call in that phase.

### `@operator_pair` — cross-phase operator binding

```json
{ "@operator_pair": {
    "name":         "CAUSE",
    "detect_phase": "Pop",
    "emit_phase":   "Sek",
    "kind":         "long_jump"
} }
```

A `long_jump` pair fires its detection pattern in one phase and emits its effect in a later phase, skipping intermediate phases. Control pairs (`kind: "control"`) fire in adjacent phases:

| Operator | Detect | Emit | Node |
|---|---|---|---|
| `IF` | Pop | Wo | `@if` |
| `THEN` | Wo | Yax | `@then` |
| `ELSE` | Wo | Sek | `@else` |
| `FALLBACK` | Ch'en | Xul | `@else` |
| `CAUSE` | Pop | Sek | — |
| `CONTRAST` | Pop | Sek | — |

---

## 7 · Loading grammars onto the canvas

1. Open the **JsonML DAG** panel from the left toolbar (Network icon).
2. Choose a grammar from the list (Nodes / Edges / Graph / Phases).
3. Click **Load** to append nodes to the canvas, or **Replace** to clear and replace.
4. The parser runs client-side — no network call beyond the JSONL fetch.
5. Phase grammars auto-layout in the C6 wheel; other grammars use a hierarchical class→term layout.

After loading, nodes are fully interactive: drag to reposition, double-click to inspect metadata, hover the right-edge port and drag to another node to open the route picker and create a typed edge.

---

## 8 · canvas.gml

`canvas.gml` at the project root is the GML schema for the canvas workspace itself. It documents:

- The 9 node kind types (`agent`, `skill`, `bot`, `workflow`, `@class`, `@term`, `phase`, `@domain`, `@category`) with their `xcfe_phase`, `uri_scheme`, and sandbox lifecycle
- All 20 edge route types from `routes.jsonl` mapped as typed edges
- The K'UHUL C6 phase wheel topology with arc weights

This file is authoritative reference for the canvas topology — it is not loaded at runtime but is the source of truth for the route picker and canvas.gml topology design.
