graph [
  id "kuhul.tools.mcp.v1"
  label "KNUMATIC MCP tool layer topology"
  schema "kuhul.tools/1"
  directed 1
  comment "MCP API tool layer: execution nodes (ccc4/vector/scorer/scxq2/gemma), SAB fold nodes, compiler routes. Extends canvas.gml with tool-layer specifics. Nodes correspond to @tool records in public/grammar/mcp-tools.jsonl."

  // ── SAB fold nodes (from sab-v1.gml) ────────────────────────────────────
  // Execution policy: host_authorized  |  topology_mutable: 0

  node [ id 0 label "Pop"  kind "sab_fold" role "fold" phase 0.0     operator "fold.perceive"    xcfe_gate "xcfe_legal" ]
  node [ id 1 label "Wo"   kind "sab_fold" role "fold" phase 0.3333  operator "fold.represent"   xcfe_gate "xcfe_legal" ]
  node [ id 2 label "Yax"  kind "sab_fold" role "fold" phase 0.6667  operator "fold.plan"        xcfe_gate "xcfe_legal" ]
  node [ id 3 label "Sek"  kind "sab_fold" role "fold" phase 1.0     operator "fold.transform"   xcfe_gate "xcfe_legal" ]
  node [ id 4 label "Chen" kind "sab_fold" role "fold" phase 1.3333  operator "fold.evaluate"    xcfe_gate "xcfe_legal" ]
  node [ id 5 label "Xul"  kind "sab_fold" role "fold" phase 1.6667  operator "fold.consolidate" xcfe_gate "xcfe_legal" ]

  // ── CCC4 tools ───────────────────────────────────────────────────────────

  node [ id 10 label "ccc4_train"  kind "ccc4"     route "POST /api/ccc4/train"  phase_node 3  description "Supervised training — feeds Sek fold" ]
  node [ id 11 label "ccc4_infer"  kind "ccc4"     route "POST /api/ccc4/infer"  phase_node 4  description "Single-turn inference — feeds Chen gate" ]

  // ── Gemma bridge ─────────────────────────────────────────────────────────

  node [ id 20 label "gemma_bridge" kind "llm"     route "POST /api/gemma/bridge/request" phase_node 3  description "Gemma3 bridge — routes to Ollama :17882 or remote" ]

  // ── Vector tools ─────────────────────────────────────────────────────────

  node [ id 30 label "operator_plan_vector" kind "vector" route "POST /api/operator/plan-vector" phase_node 1  description "Embed operator plan query as 768-D vector" ]
  node [ id 31 label "vector_lane"          kind "vector" route "POST /api/vector/lane"          phase_node 2  description "Route text through a named embedding lane" ]
  node [ id 32 label "vector_plan"          kind "vector" route "POST /api/vector/plan"          phase_node 2  description "Top-k vector search over the plan store" ]
  node [ id 33 label "chen_vector_plan"     kind "vector" route "POST /api/vector/chen-plan"     phase_node 4  description "Chen-gated plan vector — entropy threshold gate" ]
  node [ id 34 label "store_write"          kind "vector" route "POST /api/vector/store-write"   phase_node 5  description "Persist embedding + payload to vector store (Xul)" ]
  node [ id 35 label "npy_to_gguf"          kind "compiler" route "POST /api/vector/npy-to-gguf" phase_node 3  description "Convert .npy artifact to GGUF for local inference" ]

  // ── Scorer tools ─────────────────────────────────────────────────────────

  node [ id 40 label "scorer_rank"       kind "scorer" route "POST /api/scorer/rank"             phase_node 2  description "Rank candidates by relevance to query" ]
  node [ id 41 label "semantic_pressure" kind "scorer" route "POST /api/scorer/semantic-pressure" phase_node 4  description "Compute semantic pressure over a corpus" ]

  // ── Compiler tools ───────────────────────────────────────────────────────

  node [ id 50 label "gml_validate"   kind "compiler" route "POST /api/gml/validate"   phase_node 0  description "Validate GML document against schema (Pop phase)" ]
  node [ id 51 label "llama_quantize" kind "compiler" route "POST /api/model/quantize" phase_node 3  description "Quantize model checkpoint via llama.cpp" ]

  // ── SCXQ2 tools ──────────────────────────────────────────────────────────

  node [ id 60 label "scxq2_compile"    kind "scxq2" route "POST /api/scxq2/compile"    phase_node 3  description "Compile SCXQ2 source to quantized expert bytecode" ]
  node [ id 61 label "scxq2_decompile"  kind "scxq2" route "POST /api/scxq2/decompile"  phase_node 0  description "Decompile SCXQ2 bytecode to annotated source" ]
  node [ id 62 label "scxq2_roundtrip"  kind "scxq2" route "POST /api/scxq2/roundtrip"  phase_node 4  description "Compile → decompile → diff; bytecode fidelity check" ]
  node [ id 63 label "scxq2_gpu_selftest" kind "gpu"  route "POST /api/gpu/scxq2-selftest" phase_node 4  description "D3D11 GPU parity selftest — confirms compute matches CPU" ]

  // ── SAB C6 fold cycle edges ──────────────────────────────────────────────

  edge [ source 0 target 1 label "perceive_to_represent"   verb "@related_to" gate "xcfe_legal" dispatch "host_authorized" ]
  edge [ source 1 target 2 label "represent_to_plan"       verb "@related_to" gate "xcfe_legal" dispatch "host_authorized" ]
  edge [ source 2 target 3 label "plan_to_transform"       verb "@related_to" gate "xcfe_legal" dispatch "host_authorized" ]
  edge [ source 3 target 4 label "transform_to_evaluate"   verb "@related_to" gate "xcfe_legal" dispatch "host_authorized" ]
  edge [ source 4 target 5 label "evaluate_to_consolidate" verb "@related_to" gate "xcfe_legal" dispatch "host_authorized" ]
  edge [ source 5 target 0 label "consolidate_to_perceive" verb "@related_to" gate "xcfe_legal" dispatch "host_authorized" ]

  // ── Tool → SAB fold phase bindings ───────────────────────────────────────

  edge [ source 50 target 0  label "gml_validate → Pop"       kind "tool_feed"  note "validation at intake"      ]
  edge [ source 10 target 3  label "ccc4_train → Sek"         kind "tool_feed"  note "training at Sek"           ]
  edge [ source 11 target 4  label "ccc4_infer → Chen"        kind "tool_feed"  note "inference at Chen gate"    ]
  edge [ source 20 target 3  label "gemma_bridge → Sek"       kind "tool_feed"  note "LLM generation at Sek"     ]
  edge [ source 30 target 1  label "plan_vector → Wo"         kind "tool_feed"  note "embedding at Wo intake"    ]
  edge [ source 31 target 2  label "vector_lane → Yax"        kind "tool_feed"  note "lane routing at Yax"       ]
  edge [ source 32 target 2  label "vector_plan → Yax"        kind "tool_feed"  note "top-k search at Yax"       ]
  edge [ source 33 target 4  label "chen_plan → Chen"         kind "tool_feed"  note "entropy gate at Chen"      ]
  edge [ source 34 target 5  label "store_write → Xul"        kind "tool_feed"  note "persistence at Xul"        ]
  edge [ source 40 target 2  label "scorer_rank → Yax"        kind "tool_feed"  note "ranking at admission"      ]
  edge [ source 41 target 4  label "sem_pressure → Chen"      kind "tool_feed"  note "pressure gate at Chen"     ]
  edge [ source 60 target 3  label "scxq2_compile → Sek"      kind "tool_feed"  note "compilation at transform"  ]
  edge [ source 63 target 4  label "gpu_selftest → Chen"      kind "tool_feed"  note "GPU parity check at Chen"  ]
]
