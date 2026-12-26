graph [
  id "kuhul.canvas.workspace.v1"
  label "KNUMATIC Studio — workspace canvas topology"
  schema "kuhul.canvas/1"
  directed 1
  comment "Defines the node kinds, edge route types, and phase topology for the KNUMATIC Studio canvas workspace. Edge routes correspond to tool:// and phase:// URIs declared in public/grammar/routes.jsonl."

  // ── Node kind taxonomy ──────────────────────────────────────────────────

  node [ id 0 label "Agent"    kind "node_type" role "execution"    xcfe_phase "Yax"  uri_scheme "agent://"    sandboxed_until "xcfe_admitted"
    description "XCFE-admitted execution unit. Dispatches through the XCFE gate at Yax phase." ]

  node [ id 1 label "Skill"    kind "node_type" role "tool"         xcfe_phase "Sek"  uri_scheme "skill://"    sandboxed_until "mcp_published"
    description "Published MCP tool. Routes via /api/skills locally or mcp.kuhul.dev/mcp after publish." ]

  node [ id 2 label "Bot"      kind "node_type" role "orchestrator" xcfe_phase "Pop"  uri_scheme "bot://"      sandboxed_until "catalog_published"
    description "Phase bot — wraps a workflow chain and targets a publish endpoint." ]

  node [ id 3 label "Workflow" kind "node_type" role "chain"        xcfe_phase "Xul"  uri_scheme "workflow://" sandboxed_until "deployed"
    description "Ordered phase chain. Executes through the Basher executor; each step reports back to the canvas." ]

  node [ id 4 label "@class"   kind "dag_type"  role "taxonomy"     layer "bigram"    uri_scheme "dag://class/"
    description "JsonML @class — semantic taxonomy entry. Subtypes form the class hierarchy." ]

  node [ id 5 label "@term"    kind "dag_type"  role "instance"     layer "trigram"   uri_scheme "dag://term/"
    description "JsonML @term — instance of a @class. is_a edge points to its parent class." ]

  node [ id 6 label "Phase"    kind "dag_type"  role "phase_node"   layer "bigram"    uri_scheme "phase://"
    description "K'UHUL C6 phase as a queryable DAG node. @precedes edges form the phase wheel topology." ]

  node [ id 7 label "@domain"  kind "dag_type"  role "graph_root"   layer "semantic_gram" uri_scheme "dag://domain/"
    description "JsonML @domain — declares the predicate vocabulary and cycle_bound for a semantic graph." ]

  node [ id 8 label "@category" kind "dag_type" role "pattern"      layer "semantic_gram" uri_scheme "dag://category/"
    description "JsonML @category — a named traversal pattern (@select + @accumulate + @assert)." ]

  // ── Edge route types (from public/grammar/routes.jsonl) ─────────────────

  edge [ id "graph.select"          source 0 target 1 route "tool://graph/select"              kind "graph"   method "GET"    label "@select traversal — two-predicate join"       ]
  edge [ id "graph.assert"          source 0 target 2 route "tool://graph/assert"              kind "graph"   method "POST"   label "@assert gate — structural verification"        ]
  edge [ id "graph.retract"         source 1 target 0 route "tool://graph/retract"             kind "graph"   method "DELETE" label "@retract — remove assertion from store"        ]
  edge [ id "graph.shortest_path"   source 0 target 3 route "tool://graph/shortest_path"       kind "graph"   method "GET"    label "shortest_path — graph traversal distance"      ]
  edge [ id "graph.entropy"         source 3 target 2 route "tool://graph/entropy"             kind "graph"   method "POST"   label "graph.entropy — convergence measure"           ]

  edge [ id "phase.run"             source 2 target 3 route "phase://run"                      kind "phase"   method "POST"   label "phase execution — full C6 chain dispatch"      ]
  edge [ id "phase.bots.ask"        source 3 target 0 route "phase://bots/ask"                 kind "phase"   method "POST"   label "bot question — phase admission query"           ]
  edge [ id "phase.bots.read"       source 0 target 2 route "phase://bots/read"                kind "phase"   method "GET"    label "bot read — retrieve phase bot record"           ]
  edge [ id "phase.contract"        source 0 target 6 route "phase://contract"                 kind "phase"   method "GET"    label "phase contract — XCFE gate definition"          ]

  edge [ id "llm.model"             source 0 target 1 route "llm://model"                      kind "llm"     method "POST"   label "LLM inference — model generation route"         ]
  edge [ id "gemma2.embed"          source 1 target 4 route "gemma2://embed"                   kind "gemma2"  method "POST"   label "Gemma2 embed — semantic vector from term"       ]

  edge [ id "fs.read"               source 1 target 4 route "tool://fs/read"                   kind "fs"      method "GET"    label "fs.read — corpus or grammar file access"        ]
  edge [ id "fs.write"              source 1 target 4 route "tool://fs/write"                  kind "fs"      method "PUT"    label "fs.write — commit result to corpus"             ]
  edge [ id "fs.list"               source 0 target 1 route "tool://fs/list"                   kind "fs"      method "LIST"   label "fs.list — enumerate corpus entries"             ]

  edge [ id "math.evaluate"         source 5 target 4 route "tool://math/evaluate"             kind "math"    method "POST"   label "math.evaluate — Sek phase computation"          ]
  edge [ id "math.assert"           source 5 target 6 route "tool://math/assert"               kind "math"    method "POST"   label "math.assert — Chen phase gate"                  ]

  edge [ id "ts.diagnostics"        source 0 target 1 route "tool://ts/diagnostics"            kind "ts"      method "GET"    label "ts.diagnostics — type-check the skill contract" ]
  edge [ id "ts.rename"             source 1 target 1 route "tool://ts/rename"                 kind "ts"      method "POST"   label "ts.rename — refactor skill identifier"           ]

  edge [ id "runner.replay"         source 3 target 0 route "runner://replay"                  kind "runner"  method "POST"   label "runner.replay — session evidence read-back"     ]
  edge [ id "runner.proposals"      source 2 target 3 route "runner://proposals"               kind "runner"  method "LIST"   label "runner.proposals — list candidate plans"        ]

  // ── K'UHUL C6 phase wheel topology ─────────────────────────────────────

  node [ id 10 label "Pop"  is_a "Phase" role "pattern_recognition" governs "@pattern"              arc_angle "0deg"   phase_index 0 ]
  node [ id 11 label "Wo"   is_a "Phase" role "binding"             governs "@select lookup"        arc_angle "60deg"  phase_index 1 ]
  node [ id 12 label "Yax"  is_a "Phase" role "candidate_admission" governs "@select join"          arc_angle "120deg" phase_index 2 optional 1 ]
  node [ id 13 label "Sek"  is_a "Phase" role "computation"         governs "@for + @select"        arc_angle "180deg" phase_index 3 ]
  node [ id 14 label "Chen" is_a "Phase" role "render_gate"         governs "@assert gate + @text"  arc_angle "240deg" phase_index 4 ]
  node [ id 15 label "Xul"  is_a "Phase" role "history"             governs "@accumulate"           arc_angle "300deg" phase_index 5 ]

  edge [ id "pop.wo"   source 10 target 11 route "phase://precedes" kind "phase_arc" arc_weight 0.9  label "Pop → Wo"   ]
  edge [ id "wo.yax"   source 11 target 12 route "phase://precedes" kind "phase_arc" arc_weight 0.8  label "Wo → Yax"  ]
  edge [ id "wo.sek"   source 11 target 13 route "phase://precedes" kind "phase_arc" arc_weight 0.7  label "Wo → Sek"  condition "Yax optional" ]
  edge [ id "yax.sek"  source 12 target 13 route "phase://precedes" kind "phase_arc" arc_weight 0.9  label "Yax → Sek" ]
  edge [ id "sek.chen" source 13 target 14 route "phase://precedes" kind "phase_arc" arc_weight 0.9  label "Sek → Chen"]
  edge [ id "chen.xul" source 14 target 15 route "phase://precedes" kind "phase_arc" arc_weight 0.9  label "Chen → Xul"]
]
