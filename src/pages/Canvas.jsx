import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Bot, Calculator, CheckCircle2, Cpu, ExternalLink, Film,
  Github, GitBranch, Layers, Loader2, MessageCircle, MessageSquare,
  Network, Plus, RefreshCw, Search, Send, Server, Settings, Shield,
  Trash2, Wifi, X, Zap,
} from "lucide-react";
import WorkspaceCanvas from "../components/WorkspaceCanvas.jsx";
import { STUDIO_CONFIG } from "../config.js";
import { DAG_GRAMMARS, parseGrammarToDAG } from "../lib/dagParser.js";

// Routes bundled inline — matches public/grammar/routes.jsonl
const GML_ROUTES = [
  { id: "tool://graph/select",        kind: "graph",   method: "GET",    label: "@select traversal" },
  { id: "tool://graph/assert",        kind: "graph",   method: "POST",   label: "@assert gate" },
  { id: "tool://graph/retract",       kind: "graph",   method: "DELETE", label: "@retract" },
  { id: "tool://graph/shortest_path", kind: "graph",   method: "GET",    label: "shortest_path" },
  { id: "tool://graph/entropy",       kind: "graph",   method: "POST",   label: "graph.entropy" },
  { id: "phase://run",                kind: "phase",   method: "POST",   label: "phase execution" },
  { id: "phase://bots/ask",           kind: "phase",   method: "POST",   label: "bot ask" },
  { id: "phase://bots/read",          kind: "phase",   method: "GET",    label: "bot read" },
  { id: "phase://contract",           kind: "phase",   method: "GET",    label: "phase contract" },
  { id: "phase://precedes",           kind: "phase",   method: "GET",    label: "phase arc" },
  { id: "llm://model",                kind: "llm",     method: "POST",   label: "LLM inference" },
  { id: "gemma2://embed",             kind: "gemma2",  method: "POST",   label: "embed" },
  { id: "tool://fs/read",             kind: "fs",      method: "GET",    label: "fs.read" },
  { id: "tool://fs/write",            kind: "fs",      method: "PUT",    label: "fs.write" },
  { id: "tool://fs/list",             kind: "fs",      method: "LIST",   label: "fs.list" },
  { id: "tool://math/evaluate",       kind: "math",    method: "POST",   label: "math.evaluate" },
  { id: "tool://math/assert",         kind: "math",    method: "POST",   label: "math.assert" },
  { id: "tool://ts/diagnostics",      kind: "ts",      method: "GET",    label: "ts.diagnostics" },
  { id: "tool://ts/rename",           kind: "ts",      method: "POST",   label: "ts.rename" },
  { id: "runner://replay",            kind: "runner",   method: "POST",   label: "runner.replay"      },
  { id: "runner://proposals",        kind: "runner",   method: "LIST",   label: "runner.proposals"   },
  { id: "mcp://ccc4/train",          kind: "ccc4",     method: "POST",   label: "ccc4.train"         },
  { id: "mcp://ccc4/infer",          kind: "ccc4",     method: "POST",   label: "ccc4.infer"         },
  { id: "mcp://vector/lane",         kind: "vector",   method: "POST",   label: "vector.lane"        },
  { id: "mcp://vector/plan",         kind: "vector",   method: "POST",   label: "vector.plan"        },
  { id: "mcp://scorer/rank",         kind: "scorer",   method: "POST",   label: "scorer.rank"        },
  { id: "mcp://scorer/pressure",     kind: "scorer",   method: "POST",   label: "semantic.pressure"  },
  { id: "mcp://scxq2/compile",       kind: "scxq2",    method: "POST",   label: "scxq2.compile"      },
  { id: "mcp://scxq2/roundtrip",     kind: "scxq2",    method: "POST",   label: "scxq2.roundtrip"    },
  { id: "mcp://gml/validate",        kind: "compiler", method: "POST",   label: "gml.validate"       },
  { id: "mcp://model/quantize",      kind: "compiler", method: "POST",   label: "llama.quantize"     },
  { id: "mcp://gpu/scxq2-selftest",  kind: "gpu",      method: "POST",   label: "gpu.selftest"       },
];

const KIND_COLORS = {
  graph:    "text-indigo-400  bg-indigo-500/10  border-indigo-500/30",
  phase:    "text-cyan-400    bg-cyan-500/10    border-cyan-500/30",
  fs:       "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
  llm:      "text-violet-400  bg-violet-500/10  border-violet-500/30",
  math:     "text-amber-400   bg-amber-500/10   border-amber-500/30",
  ts:       "text-blue-400    bg-blue-500/10    border-blue-500/30",
  gemma2:   "text-pink-400    bg-pink-500/10    border-pink-500/30",
  runner:   "text-rose-400    bg-rose-500/10    border-rose-500/30",
  ccc4:     "text-orange-400  bg-orange-500/10  border-orange-500/30",
  vector:   "text-sky-400     bg-sky-500/10     border-sky-500/30",
  scorer:   "text-teal-400    bg-teal-500/10    border-teal-500/30",
  compiler: "text-gray-400    bg-gray-500/10    border-gray-500/30",
  scxq2:    "text-purple-400  bg-purple-500/10  border-purple-500/30",
  gpu:      "text-red-400     bg-red-500/10     border-red-500/30",
};
import {
  chatDaemon, createAgent, createBot, deleteSkill,
  listAgents, listBots, listSkills, pingDaemon, publishSkill,
} from "../mcp-client.js";

// ── Constants ─────────────────────────────────────────────────────────────

const PHASES = ["Pop", "Wo", "Yax", "Sek", "Ch'en", "Xul"];
const PHASE_META = {
  Pop:     { color: "text-purple-400",  bg: "bg-purple-500/10",  ring: "border-purple-500/40"  },
  Wo:      { color: "text-blue-400",    bg: "bg-blue-500/10",    ring: "border-blue-500/40"    },
  Yax:     { color: "text-cyan-400",    bg: "bg-cyan-500/10",    ring: "border-cyan-500/40"    },
  Sek:     { color: "text-violet-400",  bg: "bg-violet-500/10",  ring: "border-violet-500/40"  },
  "Ch'en": { color: "text-amber-400",   bg: "bg-amber-500/10",   ring: "border-amber-500/40"   },
  Xul:     { color: "text-emerald-400", bg: "bg-emerald-500/10", ring: "border-emerald-500/40" },
};

const DEFAULT_WORKFLOWS = [
  { id: "c6-full",  name: "C6 Phase Chain",  phases: ["Pop","Wo","Yax","Sek","Ch'en","Xul"], description: "Full six-phase semantic runtime.",          builtin: true },
  { id: "evidence", name: "Evidence Loop",    phases: ["Pop","Yax","Ch'en","Xul"],            description: "Accumulate → verify → emit.",               builtin: true },
  { id: "analogy",  name: "Analogy Collapse", phases: ["Wo","Yax","Sek","Xul"],               description: "Setup → crystallize → collapse → resolve.", builtin: true },
];

const TOOLBAR_ITEMS = [
  { id: "agents",    icon: Bot,           label: "Agents",    color: "text-cyan-400",    hoverBg: "hover:bg-cyan-500/10"    },
  { id: "skills",    icon: Zap,           label: "Skills",    color: "text-violet-400",  hoverBg: "hover:bg-violet-500/10"  },
  { id: "bots",      icon: Cpu,           label: "Bots",      color: "text-emerald-400", hoverBg: "hover:bg-emerald-500/10" },
  { id: "workflows", icon: GitBranch,     label: "Workflows", color: "text-purple-400",  hoverBg: "hover:bg-purple-500/10"  },
  { id: "dag",       icon: Network,       label: "JsonML DAG",color: "text-amber-400",   hoverBg: "hover:bg-amber-500/10"   },
  { id: "research",  icon: Search,        label: "Research",  color: "text-teal-400",    hoverBg: "hover:bg-teal-500/10"    },
  { id: "mcp_tools", icon: Server,        label: "MCP Tools", color: "text-indigo-400",  hoverBg: "hover:bg-indigo-500/10"  },
  { id: "mml_aiml",  icon: Calculator,    label: "MML/AIML",  color: "text-amber-400",   hoverBg: "hover:bg-amber-500/10"   },
  { id: "daemon",    icon: MessageSquare, label: "Daemon",    color: "text-blue-400",    hoverBg: "hover:bg-blue-500/10"    },
];

// ── Shared UI ─────────────────────────────────────────────────────────────

function StatusDot({ status }) {
  if (status === "checking") return <Loader2 className="h-2.5 w-2.5 animate-spin text-gray-500" />;
  if (status === "online")   return <span className="h-2 w-2 rounded-full bg-emerald-400" />;
  return <span className="h-2 w-2 rounded-full bg-red-500" />;
}

function PanelHeader({ label, icon: Icon, iconColor, onClose }) {
  return (
    <div className="flex items-center justify-between border-b border-purple-900/30 px-4 py-3">
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${iconColor}`} />
        <span className="text-sm font-bold text-white">{label}</span>
      </div>
      <button onClick={onClose} className="rounded-lg p-1 text-gray-600 hover:bg-white/5 hover:text-gray-300 transition-colors">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function MiniField({ label, id, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</label>
      <input
        id={id} type={type} value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-purple-900/30 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder-gray-700 focus:border-cyan-500/50 focus:outline-none transition-colors"
      />
    </div>
  );
}

function PhaseSelect({ value, onChange }) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Phase</label>
      <div className="grid grid-cols-3 gap-1">
        {PHASES.map((p) => {
          const m = PHASE_META[p];
          return (
            <button
              key={p} type="button" onClick={() => onChange(p)}
              className={`rounded-lg border py-1 text-[10px] font-bold transition-all ${
                value === p
                  ? `${m.ring} ${m.bg} ${m.color}`
                  : "border-purple-900/20 bg-black/20 text-gray-600 hover:border-purple-500/30 hover:text-gray-400"
              }`}
            >
              {p}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AddCanvasBtn({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/8 py-1.5 text-[10px] font-bold text-purple-300 hover:bg-purple-500/15 hover:text-purple-200 transition-colors"
    >
      <Plus className="h-3 w-3" /> Add to canvas
    </button>
  );
}

function ItemRow({ item, typeColor, onAdd, onDelete }) {
  return (
    <div className="rounded-xl border border-purple-900/20 bg-black/20 p-3 space-y-2">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-white">{item.name || item.id}</p>
          {item.phase && <p className={`text-[10px] font-semibold ${typeColor}`}>{item.phase}</p>}
          {item.description && <p className="truncate text-[10px] text-gray-600">{item.description}</p>}
        </div>
        {onDelete && (
          <button onClick={() => onDelete(item.id)} className="flex-shrink-0 p-0.5 text-gray-700 hover:text-red-400 transition-colors">
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>
      <AddCanvasBtn onClick={() => onAdd(item)} />
    </div>
  );
}

// ── Panel components ──────────────────────────────────────────────────────

function AgentsPanel({ agents, loading, onRefresh, onAddNode }) {
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ id: "", name: "", description: "", phase: "Pop", mcp_route: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleCreate = async () => {
    if (!draft.id.trim()) { setErr("Agent ID required."); return; }
    setSaving(true); setErr("");
    try {
      await createAgent(draft);
      setShowForm(false);
      setDraft({ id: "", name: "", description: "", phase: "Pop", mcp_route: "" });
      onRefresh();
    } catch (e) { setErr(e.message || "Create failed."); } finally { setSaving(false); }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600">
          {agents ? `${agents.length} agents` : "Loading…"}
        </span>
        <div className="flex gap-1">
          <button onClick={onRefresh} className="rounded-lg p-1.5 text-gray-600 hover:bg-white/5 hover:text-gray-300 transition-colors"><RefreshCw className="h-3 w-3" /></button>
          <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/8 px-2 py-1 text-[10px] font-bold text-cyan-400 hover:bg-cyan-500/15 transition-colors">
            <Plus className="h-3 w-3" /> New
          </button>
        </div>
      </div>
      {showForm && (
        <div className="rounded-xl border border-cyan-500/20 bg-black/30 p-3 space-y-2.5">
          {err && <p className="rounded-lg bg-red-500/10 px-2 py-1.5 text-[10px] text-red-300">{err}</p>}
          <MiniField label="ID *" id="ag-id" value={draft.id} onChange={(v) => setDraft((d) => ({ ...d, id: v }))} placeholder="my-agent" />
          <MiniField label="Name" id="ag-name" value={draft.name} onChange={(v) => setDraft((d) => ({ ...d, name: v }))} placeholder="My Agent" />
          <MiniField label="Description" id="ag-desc" value={draft.description} onChange={(v) => setDraft((d) => ({ ...d, description: v }))} placeholder="What it does" />
          <MiniField label="MCP Route" id="ag-route" value={draft.mcp_route} onChange={(v) => setDraft((d) => ({ ...d, mcp_route: v }))} placeholder="/agents/my-agent" />
          <PhaseSelect value={draft.phase} onChange={(v) => setDraft((d) => ({ ...d, phase: v }))} />
          <div className="flex gap-2 pt-1">
            <button onClick={handleCreate} disabled={saving} className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-600 px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-50 transition-all hover:from-purple-700 hover:to-cyan-700">
              {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
              {saving ? "Saving…" : "Create"}
            </button>
            <button onClick={() => setShowForm(false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-semibold text-gray-500 hover:text-gray-300 transition-colors">Cancel</button>
          </div>
        </div>
      )}
      {loading ? (
        <div className="flex items-center justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-gray-700" /></div>
      ) : agents && agents.length > 0 ? (
        <div className="space-y-2">
          {agents.map((a) => (
            <ItemRow key={a.id} item={a} typeColor="text-cyan-400" onAdd={(ag) => onAddNode({ type: "agent", ...ag })} />
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-xs text-gray-700">No agents yet — create one above</p>
      )}
    </div>
  );
}

function SkillsPanel({ skills, loading, onRefresh, onAddNode }) {
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ id: "", name: "", description: "", route: "", input_schema: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleCreate = async () => {
    if (!draft.id.trim()) { setErr("Skill ID required."); return; }
    setSaving(true); setErr("");
    try {
      await publishSkill(draft);
      setShowForm(false);
      setDraft({ id: "", name: "", description: "", route: "", input_schema: "" });
      onRefresh();
    } catch (e) { setErr(e.message || "Create failed."); } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try { await deleteSkill(id); onRefresh(); } catch { /* noop */ }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600">{skills ? `${skills.length} skills` : "Loading…"}</span>
        <div className="flex gap-1">
          <button onClick={onRefresh} className="rounded-lg p-1.5 text-gray-600 hover:bg-white/5 hover:text-gray-300 transition-colors"><RefreshCw className="h-3 w-3" /></button>
          <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/8 px-2 py-1 text-[10px] font-bold text-violet-400 hover:bg-violet-500/15 transition-colors">
            <Plus className="h-3 w-3" /> New
          </button>
        </div>
      </div>
      {showForm && (
        <div className="rounded-xl border border-violet-500/20 bg-black/30 p-3 space-y-2.5">
          {err && <p className="rounded-lg bg-red-500/10 px-2 py-1.5 text-[10px] text-red-300">{err}</p>}
          <MiniField label="ID *" id="sk-id" value={draft.id} onChange={(v) => setDraft((d) => ({ ...d, id: v }))} placeholder="my-skill" />
          <MiniField label="Name" id="sk-name" value={draft.name} onChange={(v) => setDraft((d) => ({ ...d, name: v }))} placeholder="My Skill" />
          <MiniField label="Description" id="sk-desc" value={draft.description} onChange={(v) => setDraft((d) => ({ ...d, description: v }))} placeholder="What it does" />
          <MiniField label="Route" id="sk-route" value={draft.route} onChange={(v) => setDraft((d) => ({ ...d, route: v }))} placeholder="/skills/my-skill" />
          <div className="flex gap-2 pt-1">
            <button onClick={handleCreate} disabled={saving} className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-50 transition-all">
              {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />} {saving ? "Saving…" : "Publish"}
            </button>
            <button onClick={() => setShowForm(false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-semibold text-gray-500 hover:text-gray-300 transition-colors">Cancel</button>
          </div>
        </div>
      )}
      {loading ? (
        <div className="flex items-center justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-gray-700" /></div>
      ) : skills && skills.length > 0 ? (
        <div className="space-y-2">
          {skills.map((s) => (
            <ItemRow key={s.id} item={s} typeColor="text-violet-400" onAdd={(sk) => onAddNode({ type: "skill", ...sk })} onDelete={handleDelete} />
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-xs text-gray-700">No skills yet</p>
      )}
    </div>
  );
}

function BotsPanel({ bots, loading, onRefresh, onAddNode }) {
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ id: "", name: "", description: "", workflow_id: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleCreate = async () => {
    if (!draft.id.trim()) { setErr("Bot ID required."); return; }
    setSaving(true); setErr("");
    try {
      await createBot(draft);
      setShowForm(false);
      setDraft({ id: "", name: "", description: "", workflow_id: "" });
      onRefresh();
    } catch (e) { setErr(e.message || "Create failed."); } finally { setSaving(false); }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600">{bots ? `${bots.length} bots` : "Loading…"}</span>
        <div className="flex gap-1">
          <button onClick={onRefresh} className="rounded-lg p-1.5 text-gray-600 hover:bg-white/5 hover:text-gray-300 transition-colors"><RefreshCw className="h-3 w-3" /></button>
          <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-2 py-1 text-[10px] font-bold text-emerald-400 hover:bg-emerald-500/15 transition-colors">
            <Plus className="h-3 w-3" /> New
          </button>
        </div>
      </div>
      {showForm && (
        <div className="rounded-xl border border-emerald-500/20 bg-black/30 p-3 space-y-2.5">
          {err && <p className="rounded-lg bg-red-500/10 px-2 py-1.5 text-[10px] text-red-300">{err}</p>}
          <MiniField label="ID *" id="bt-id" value={draft.id} onChange={(v) => setDraft((d) => ({ ...d, id: v }))} placeholder="my-bot" />
          <MiniField label="Name" id="bt-name" value={draft.name} onChange={(v) => setDraft((d) => ({ ...d, name: v }))} placeholder="My Bot" />
          <MiniField label="Description" id="bt-desc" value={draft.description} onChange={(v) => setDraft((d) => ({ ...d, description: v }))} placeholder="What it does" />
          <MiniField label="Workflow ID" id="bt-wf" value={draft.workflow_id} onChange={(v) => setDraft((d) => ({ ...d, workflow_id: v }))} placeholder="c6-full" />
          <div className="flex gap-2 pt-1">
            <button onClick={handleCreate} disabled={saving} className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-emerald-600 to-cyan-600 px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-50 transition-all">
              {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />} {saving ? "Saving…" : "Create"}
            </button>
            <button onClick={() => setShowForm(false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-semibold text-gray-500 hover:text-gray-300 transition-colors">Cancel</button>
          </div>
        </div>
      )}
      {loading ? (
        <div className="flex items-center justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-gray-700" /></div>
      ) : bots && bots.length > 0 ? (
        <div className="space-y-2">
          {bots.map((b) => (
            <ItemRow key={b.id} item={b} typeColor="text-emerald-400" onAdd={(bt) => onAddNode({ type: "bot", ...bt })} />
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-xs text-gray-700">No bots yet</p>
      )}
    </div>
  );
}

function WorkflowsPanel({ workflows, onAddNode }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600">{workflows.length} workflows</span>
      <div className="space-y-2">
        {workflows.map((wf) => (
          <div key={wf.id} className="rounded-xl border border-purple-900/20 bg-black/20 p-3 space-y-2">
            <div>
              <p className="text-xs font-bold text-white">{wf.name}</p>
              <p className="text-[10px] text-gray-600">{wf.description}</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {wf.phases.map((p) => (
                  <span key={p} className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${PHASE_META[p]?.bg || "bg-gray-700/40"} ${PHASE_META[p]?.color || "text-gray-400"}`}>{p}</span>
                ))}
              </div>
            </div>
            <AddCanvasBtn onClick={() => onAddNode({ type: "workflow", id: wf.id, name: wf.name, phase: wf.phases[0] || "Pop" })} />
          </div>
        ))}
      </div>
    </div>
  );
}

function DagPanel({ onLoad, hasNodes }) {
  const [loading, setLoading] = useState(null);
  const [loaded, setLoaded]   = useState({});
  const [err, setErr]         = useState(null);

  const load = async (grammar, replace) => {
    setLoading(grammar.id);
    setErr(null);
    try {
      const res  = await fetch(grammar.file);
      const text = await res.text();
      const dag  = parseGrammarToDAG(text);
      onLoad(dag, replace);
      setLoaded((prev) => ({ ...prev, [grammar.id]: { nodes: dag.nodes.length, edges: dag.edges.length } }));
    } catch (e) {
      setErr(`Failed to load ${grammar.label}: ${e.message}`);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">JsonML DAG Grammars</p>
        <p className="text-[10px] text-gray-700">Load a grammar to visualise its @class/@term nodes and predicate edges.</p>
      </div>
      {err && <p className="rounded-lg bg-red-500/10 px-2 py-1.5 text-[10px] text-red-300">{err}</p>}
      <div className="space-y-2">
        {DAG_GRAMMARS.map((g) => {
          const info = loaded[g.id];
          const isLoading = loading === g.id;
          return (
            <div key={g.id} className="rounded-xl border border-amber-900/20 bg-black/20 p-3 space-y-2">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-amber-300">{g.label}</p>
                  {info && (
                    <span className="rounded px-1.5 py-0.5 text-[9px] font-semibold bg-emerald-500/15 text-emerald-400">
                      {info.nodes}n · {info.edges}e
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-600">{g.desc}</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => load(g, true)}
                  disabled={isLoading}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/8 py-1.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/15 disabled:opacity-50 transition-colors"
                >
                  {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Network className="h-3 w-3" />}
                  Load
                </button>
                {hasNodes && (
                  <button
                    onClick={() => load(g, false)}
                    disabled={isLoading}
                    className="flex items-center gap-1 rounded-lg border border-purple-500/20 bg-purple-500/8 px-2 py-1.5 text-[10px] font-bold text-purple-400 hover:bg-purple-500/15 disabled:opacity-50 transition-colors"
                    title="Merge into existing canvas"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="rounded-xl border border-purple-900/20 bg-black/20 p-3 space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Schema</p>
        <p className="font-mono text-[9px] text-gray-700 leading-relaxed">
          {"@class → taxonomy node\n@term  → instance node\n@is_a / @performs / @causes\n@precedes → edge predicates"}
        </p>
      </div>
    </div>
  );
}

function DaemonPanel({ daemonStatus }) {
  const [log, setLog]     = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy]   = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [log]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setLog((prev) => [...prev, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await chatDaemon(text);
      setLog((prev) => [...prev, { role: "daemon", text: res.reply || res.response || JSON.stringify(res) }]);
    } catch (e) {
      setLog((prev) => [...prev, { role: "error", text: e.message || "Daemon unreachable" }]);
    } finally { setBusy(false); }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-purple-900/30 px-4 py-2">
        <StatusDot status={daemonStatus} />
        <span className="text-[10px] text-gray-500 font-mono">port 9032</span>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
        {log.length === 0 && <p className="py-6 text-center text-xs text-gray-700">Start a conversation with the KNUMATIC Daemon</p>}
        {log.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
              m.role === "user"  ? "bg-purple-500/15 text-purple-100" :
              m.role === "error" ? "bg-red-500/10 text-red-300 font-mono" :
                                   "border border-purple-900/20 bg-black/30 text-gray-200 font-mono"
            }`}>{m.text}</div>
          </div>
        ))}
        {busy && <div className="flex justify-start"><div className="rounded-xl border border-purple-900/20 bg-black/30 px-3 py-2"><Loader2 className="h-3 w-3 animate-spin text-gray-600" /></div></div>}
        <div ref={endRef} />
      </div>
      <div className="border-t border-purple-900/30 p-3">
        <div className="flex gap-2">
          <input
            value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="chat with daemon…" disabled={daemonStatus === "offline"}
            className="flex-1 rounded-xl border border-purple-900/30 bg-black/40 px-3 py-2 text-xs text-white placeholder-gray-700 focus:border-cyan-500/50 focus:outline-none disabled:opacity-40 transition-colors"
          />
          <button onClick={send} disabled={busy || !input.trim() || daemonStatus === "offline"}
            className="rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40 hover:from-purple-700 hover:to-cyan-700 transition-all">
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ResearchPanel({ onAddNode }) {
  const [tools, setTools] = useState(null);
  const [err, setErr]     = useState(null);

  useEffect(() => {
    fetch("/grammar/research-loop.jsonl")
      .then((r) => r.text())
      .then((text) => {
        const rows = text.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
        const contracts = rows.filter((r) => r["@source-contract"] || r["@embed-rank-contract"] || r["@thin-response-contract"]);
        setTools(contracts);
      })
      .catch((e) => setErr(e.message));
  }, []);

  const contractLabel = (obj) => {
    if (obj["@source-contract"])      return "@source-contract";
    if (obj["@embed-rank-contract"])  return "@embed-rank-contract";
    if (obj["@thin-response-contract"]) return "@thin-response-contract";
    return Object.keys(obj)[0] || "contract";
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Research Loop Grammar</p>
        <p className="text-[10px] text-gray-700">Multi-source retrieval: grammar :9040 · corpus :8789 · gemma3 :17882</p>
      </div>
      {err && <p className="rounded-lg bg-red-500/10 px-2 py-1.5 text-[10px] text-red-300">{err}</p>}
      {tools ? (
        <div className="space-y-2">
          {tools.map((t, i) => (
            <div key={i} className="rounded-xl border border-teal-900/20 bg-black/20 p-3 space-y-1">
              <p className="font-mono text-[10px] font-bold text-teal-400">{contractLabel(t)}</p>
              <p className="text-[9px] text-gray-700 leading-relaxed">
                {JSON.stringify(Object.values(t)[0]).slice(0, 120)}…
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-gray-700" /></div>
      )}
      <div className="border-t border-purple-900/20 pt-3 space-y-1.5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Add to canvas</p>
        <button
          onClick={() => onAddNode({ type: "research", name: "Research Bot", phase: "Wo" })}
          className="flex w-full items-center gap-2 rounded-xl border border-teal-500/30 bg-teal-500/8 px-3 py-2 text-xs text-teal-400 hover:bg-teal-500/15 transition-colors"
        >
          <Search className="h-3.5 w-3.5" /> Research node
        </button>
      </div>
    </div>
  );
}

function McpToolsPanel({ onAddNode }) {
  const [tools, setTools] = useState(null);
  const [err, setErr]     = useState(null);

  useEffect(() => {
    fetch("/grammar/mcp-tools.jsonl")
      .then((r) => r.text())
      .then((text) => {
        const rows = text.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
        setTools(rows.filter((r) => r["@tool"]).map((r) => r["@tool"]));
      })
      .catch((e) => setErr(e.message));
  }, []);

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600">
          {tools ? `${tools.length} tools` : "Loading…"}
        </span>
      </div>
      {err && <p className="rounded-lg bg-red-500/10 px-2 py-1.5 text-[10px] text-red-300">{err}</p>}
      {tools ? (
        <div className="space-y-2">
          {tools.map((t) => {
            const cls = KIND_COLORS[t.kind] || "text-gray-400 bg-gray-500/10 border-gray-500/30";
            return (
              <div key={t.id} className="rounded-xl border border-indigo-900/20 bg-black/20 p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-white">{t.label}</p>
                      <span className={`inline-flex rounded px-1 py-0.5 text-[9px] font-bold border ${cls}`}>{t.kind}</span>
                    </div>
                    <p className="font-mono text-[9px] text-indigo-400/70 mt-0.5">{t.route}</p>
                    {t.note && <p className="text-[9px] text-gray-700 mt-0.5 truncate">{t.note}</p>}
                  </div>
                </div>
                <button
                  onClick={() => onAddNode({ type: "mcp", id: t.id, name: t.label, phase: t.phase || "Sek", meta: t })}
                  className="flex w-full items-center justify-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/8 py-1 text-[10px] font-bold text-indigo-400 hover:bg-indigo-500/15 transition-colors"
                >
                  <Plus className="h-3 w-3" /> Add to canvas
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-gray-700" /></div>
      )}
    </div>
  );
}

function MmlAimlPanel({ onAddNode }) {
  const [aimlRules, setAimlRules] = useState(null);
  const [tab, setTab] = useState("aiml");
  const [frameIdx, setFrameIdx] = useState(1);
  const [err, setErr] = useState(null);

  useEffect(() => {
    fetch("/grammar/aiml-rules.jsonl")
      .then((r) => r.text())
      .then((text) => {
        const rows = text.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
        setAimlRules(rows.filter((r) => r["@aiml"]).map((r) => r["@aiml"]));
      })
      .catch((e) => setErr(e.message));
  }, []);

  const PHASE_COLORS = {
    Pop: "text-purple-400", Wo: "text-blue-400", Yax: "text-cyan-400",
    Sek: "text-violet-400", Chen: "text-amber-400", Xul: "text-emerald-400",
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Tab switcher */}
      <div className="flex rounded-lg border border-purple-900/30 overflow-hidden">
        {["aiml", "svg3d", "gravity"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${
              tab === t ? "bg-purple-500/15 text-purple-300" : "text-gray-600 hover:text-gray-400"
            }`}
          >
            {t === "aiml" ? "AIML" : t === "svg3d" ? "Frame" : "Gravity"}
          </button>
        ))}
      </div>

      {/* AIML tab */}
      {tab === "aiml" && (
        <>
          {err && <p className="rounded-lg bg-red-500/10 px-2 py-1.5 text-[10px] text-red-300">{err}</p>}
          {aimlRules ? (
            <div className="space-y-2">
              {aimlRules.map((r) => (
                <div key={r.id} className="rounded-xl border border-sky-900/20 bg-black/20 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-bold ${PHASE_COLORS[r.phase] || "text-gray-400"}`}>{r.phase}</span>
                    <span className="text-gray-700">·</span>
                    <p className="font-mono text-[10px] text-sky-300 truncate">{r.pattern}</p>
                  </div>
                  <p className="text-[9px] text-gray-700 line-clamp-2">{r.template?.slice(0, 90)}…</p>
                  <button
                    onClick={() => onAddNode({ type: "aiml", name: r.pattern, phase: r.phase, meta: r })}
                    className="flex w-full items-center justify-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/8 py-1 text-[10px] font-bold text-sky-400 hover:bg-sky-500/15 transition-colors"
                  >
                    <Plus className="h-3 w-3" /> Add rule node
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-gray-700" /></div>
          )}
        </>
      )}

      {/* SVG3D / Storyboard frame tab */}
      {tab === "svg3d" && (
        <div className="space-y-3">
          <p className="text-[10px] text-gray-600 leading-relaxed">
            SVG3D frame nodes represent storyboard beats. Connect them in sequence to define a camera story.
            Camera ops: cut / focus / pan / zoom / reel.
          </p>
          <div className="rounded-xl border border-rose-900/20 bg-black/20 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Frame index</label>
              <input
                type="number" min="1" max="99" value={frameIdx}
                onChange={(e) => setFrameIdx(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-14 rounded border border-rose-900/30 bg-black/40 px-2 py-1 text-xs text-white text-center focus:outline-none"
              />
            </div>
            <button
              onClick={() => onAddNode({ type: "svg3d", name: `Frame ${frameIdx}`, phase: "Pop", frameIndex: frameIdx })}
              className="flex w-full items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/8 py-1.5 text-[10px] font-bold text-rose-400 hover:bg-rose-500/15 transition-colors"
            >
              <Film className="h-3 w-3" /> Add frame node
            </button>
          </div>
          <div className="rounded-xl border border-purple-900/20 bg-black/20 p-3 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Camera grammar</p>
            <p className="font-mono text-[9px] text-gray-600 leading-relaxed">
              {"@camera-contract:\n  actions: cut | focus | pan | zoom\n          reset | advance | back | reel\n  target: .lattice SVG (scale+translate)\n  transition: cubic-bezier(.22,.61,.36,1)\n  default-duration: 600ms"}
            </p>
          </div>
        </div>
      )}

      {/* Gravity well tab */}
      {tab === "gravity" && (
        <div className="space-y-3">
          <p className="text-[10px] text-gray-600 leading-relaxed">
            Gravity wells attract nearby nodes toward their center. Nodes within the well radius drift gently inward at ~20fps. Drag the well to reposition the field.
          </p>
          <div className="rounded-xl border border-purple-900/20 bg-black/20 p-3 space-y-2">
            <button
              onClick={() => onAddNode({ type: "gravity", name: "Gravity Well", gravityRadius: 300 })}
              className="flex w-full items-center justify-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/8 py-1.5 text-[10px] font-bold text-purple-400 hover:bg-purple-500/15 transition-colors"
            >
              <Plus className="h-3 w-3" /> Add gravity well
            </button>
          </div>
          <div className="rounded-xl border border-purple-900/20 bg-black/20 p-3 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Physics</p>
            <p className="font-mono text-[9px] text-gray-600 leading-relaxed">
              {"F = 0.0012 · (1 - dist/radius)\ndist: node center → well center\nradius: 300px default\npause: while dragging any node"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsPanel({ daemonStatus, mcpStatus }) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Connections</p>
        {[
          { icon: Wifi,  label: "KNUMATIC Daemon", addr: STUDIO_CONFIG.daemonUrl, status: daemonStatus, color: "text-blue-400" },
          { icon: Shield,label: "MCP Gateway",     addr: STUDIO_CONFIG.mcpUrl,    status: mcpStatus,    color: "text-emerald-400" },
        ].map((c) => (
          <div key={c.label} className={`flex items-center gap-3 rounded-xl border p-3 ${
            c.status === "online"  ? "border-emerald-900/40 bg-emerald-500/5" :
            c.status === "offline" ? "border-red-900/40 bg-red-500/5" :
                                     "border-purple-900/30 bg-black/20"}`}>
            <c.icon className={`h-4 w-4 flex-shrink-0 ${c.color}`} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">{c.label}</p>
              <p className="truncate font-mono text-[10px] text-gray-600">{c.addr}</p>
            </div>
            <StatusDot status={c.status} />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Source</p>
        {[
          { label: "knumatic-studio", href: "https://github.com/cannaseedus-bot/knumatic-studio" },
          { label: "knumatic-daemon",  href: "https://github.com/cannaseedus-bot/knumatic-daemon"  },
          { label: "mcp.kuhul.dev",    href: "https://mcp.kuhul.dev"                               },
        ].map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-xl border border-purple-900/20 bg-black/20 px-3 py-2 text-xs text-gray-400 hover:border-purple-500/30 hover:text-white transition-all">
            <Github className="h-3.5 w-3.5" />
            {l.label}
            <ExternalLink className="ml-auto h-3 w-3 opacity-30" />
          </a>
        ))}
      </div>
      <div className="rounded-xl border border-purple-900/20 bg-black/20 p-3 space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Quick start</p>
        <pre className="whitespace-pre-wrap font-mono text-[10px] text-gray-500 leading-relaxed">{`git clone github.com/cannaseedus-bot/knumatic-studio
cd knumatic-studio && npm install
npm start`}</pre>
      </div>
    </div>
  );
}

// ── Route picker modal ────────────────────────────────────────────────────

function RoutePickerModal({ fromNode, toNode, onPick, onCancel }) {
  const groups = GML_ROUTES.reduce((acc, r) => {
    if (!acc[r.kind]) acc[r.kind] = [];
    acc[r.kind].push(r);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onCancel}>
      <div
        className="w-96 max-h-[70vh] overflow-y-auto rounded-2xl border border-purple-500/40 bg-[#0d0d1a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-purple-900/30 px-4 py-3">
          <div>
            <p className="text-sm font-bold text-white">Connect via route</p>
            <p className="text-[10px] text-gray-600 font-mono">
              {fromNode?.name || "?"} <ArrowRight className="inline h-2.5 w-2.5" /> {toNode?.name || "?"}
            </p>
          </div>
          <button onClick={onCancel} className="rounded-lg p-1 text-gray-600 hover:text-gray-300"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-3 space-y-3">
          {Object.entries(groups).map(([kind, routes]) => {
            const cls = KIND_COLORS[kind] || "text-gray-400 bg-gray-500/10 border-gray-500/30";
            return (
              <div key={kind}>
                <p className={`mb-1 inline-flex rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border ${cls}`}>{kind}</p>
                <div className="space-y-1">
                  {routes.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => onPick(r)}
                      className="flex w-full items-center gap-3 rounded-xl border border-purple-900/20 bg-black/20 px-3 py-2 text-left transition-all hover:border-purple-500/30 hover:bg-purple-500/5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-[11px] font-semibold text-gray-200">{r.id}</p>
                        <p className="text-[10px] text-gray-600">{r.label}</p>
                      </div>
                      <span className="flex-shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold bg-gray-700/60 text-gray-500">{r.method}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Toolbar ───────────────────────────────────────────────────────────────

function Toolbar({ activePanel, onToggle, daemonStatus }) {
  return (
    <div className="flex h-full w-14 flex-col items-center border-r border-purple-900/30 bg-[#0d0d1a] py-3 gap-0.5 flex-shrink-0">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-cyan-600 shadow-lg shadow-purple-900/40">
        <Layers className="h-4 w-4 text-white" />
      </div>
      {TOOLBAR_ITEMS.map((t) => {
        const Icon = t.icon;
        const active = activePanel === t.id;
        return (
          <button key={t.id} onClick={() => onToggle(t.id)} title={t.label}
            className={`group relative flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
              active ? `${t.hoverBg} border border-purple-500/30 ${t.color}` :
                       `text-gray-700 ${t.hoverBg} hover:border hover:border-purple-900/30 hover:text-gray-400`}`}>
            <Icon className="h-4 w-4" />
            {active && <span className="absolute left-0 h-5 w-0.5 rounded-r bg-cyan-400" />}
            <span className="pointer-events-none absolute left-12 z-50 hidden whitespace-nowrap rounded-lg border border-purple-900/40 bg-[#0d0d1a] px-2 py-1 text-[10px] font-semibold text-gray-300 shadow-xl group-hover:block">
              {t.label}
              {t.id === "daemon" && <span className="ml-1.5 inline-flex"><StatusDot status={daemonStatus} /></span>}
            </span>
          </button>
        );
      })}
      <div className="mt-auto">
        <button onClick={() => onToggle("settings")} title="Settings"
          className={`group relative flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
            activePanel === "settings" ? "border border-purple-500/30 bg-gray-500/10 text-gray-300" :
                                         "text-gray-700 hover:border hover:border-purple-900/30 hover:bg-gray-500/5 hover:text-gray-400"}`}>
          <Settings className="h-4 w-4" />
          {activePanel === "settings" && <span className="absolute left-0 h-5 w-0.5 rounded-r bg-cyan-400" />}
          <span className="pointer-events-none absolute left-12 z-50 hidden whitespace-nowrap rounded-lg border border-purple-900/40 bg-[#0d0d1a] px-2 py-1 text-[10px] font-semibold text-gray-300 shadow-xl group-hover:block">
            Settings
          </span>
        </button>
      </div>
    </div>
  );
}

// ── Panel content router ──────────────────────────────────────────────────

const PANEL_META = {
  agents:    { icon: Bot,           label: "Agents",     iconColor: "text-cyan-400"    },
  skills:    { icon: Zap,           label: "Skills",     iconColor: "text-violet-400"  },
  bots:      { icon: Cpu,           label: "Bots",       iconColor: "text-emerald-400" },
  workflows: { icon: GitBranch,     label: "Workflows",  iconColor: "text-purple-400"  },
  dag:       { icon: Network,       label: "JsonML DAG", iconColor: "text-amber-400"   },
  research:  { icon: Search,        label: "Research",   iconColor: "text-teal-400"    },
  mcp_tools: { icon: Server,        label: "MCP Tools",  iconColor: "text-indigo-400"  },
  mml_aiml:  { icon: Calculator,    label: "MML / AIML", iconColor: "text-amber-400"   },
  daemon:    { icon: MessageSquare, label: "Daemon",     iconColor: "text-blue-400"    },
  settings:  { icon: Settings,      label: "Settings",   iconColor: "text-gray-400"    },
};

function PanelContent({ panelId, agents, skills, bots, workflows, loading, daemonStatus, mcpStatus,
                        onRefresh, onAddNode, onLoadDag, hasNodes, onClose }) { // eslint-disable-line no-unused-vars
  const meta = PANEL_META[panelId] || PANEL_META.settings;
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PanelHeader label={meta.label} icon={meta.icon} iconColor={meta.iconColor} onClose={onClose} />
      <div className="flex-1 overflow-y-auto min-h-0">
        {panelId === "agents"    && <AgentsPanel agents={agents} loading={loading} onRefresh={onRefresh} onAddNode={onAddNode} />}
        {panelId === "skills"    && <SkillsPanel skills={skills} loading={loading} onRefresh={onRefresh} onAddNode={onAddNode} />}
        {panelId === "bots"      && <BotsPanel bots={bots} loading={loading} onRefresh={onRefresh} onAddNode={onAddNode} />}
        {panelId === "workflows" && <WorkflowsPanel workflows={workflows} onAddNode={onAddNode} />}
        {panelId === "dag"       && <DagPanel onLoad={onLoadDag} hasNodes={hasNodes} />}
        {panelId === "research"  && <ResearchPanel onAddNode={onAddNode} />}
        {panelId === "mcp_tools" && <McpToolsPanel onAddNode={onAddNode} />}
        {panelId === "mml_aiml"  && <MmlAimlPanel onAddNode={onAddNode} />}
        {panelId === "daemon"    && <DaemonPanel daemonStatus={daemonStatus} />}
        {panelId === "settings"  && <SettingsPanel daemonStatus={daemonStatus} mcpStatus={mcpStatus} />}
      </div>
    </div>
  );
}

// ── Node edit overlay ─────────────────────────────────────────────────────

const NODE_TYPES = ["agent", "skill", "bot", "workflow"];

function NodeEditOverlay({ node, onSave, onClose }) {
  const [draft, setDraft] = useState({ name: node.name || "", phase: node.phase || "Pop", type: node.type || "agent" });

  const save = () => { onSave(node.id, draft); onClose(); };

  return (
    <div className="absolute bottom-6 right-6 z-50 w-72 rounded-2xl border border-purple-500/40 bg-[#0d0d1a]/95 shadow-2xl backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-purple-900/30 px-4 py-3">
        <span className="text-sm font-bold text-white">Edit node</span>
        <button onClick={onClose} className="rounded-lg p-1 text-gray-600 hover:text-gray-300 transition-colors"><X className="h-4 w-4" /></button>
      </div>
      <div className="p-4 space-y-3">
        <MiniField label="Name" id="edit-name" value={draft.name} onChange={(v) => setDraft((d) => ({ ...d, name: v }))} placeholder="Node name" />
        {!node.dagType && (
          <>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Type</label>
              <div className="grid grid-cols-4 gap-1">
                {NODE_TYPES.map((t) => (
                  <button key={t} type="button" onClick={() => setDraft((d) => ({ ...d, type: t }))}
                    className={`rounded-lg border py-1 text-[10px] font-bold capitalize transition-all ${
                      draft.type === t ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-300" :
                                         "border-purple-900/20 bg-black/20 text-gray-600 hover:border-purple-500/30 hover:text-gray-400"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <PhaseSelect value={draft.phase} onChange={(v) => setDraft((d) => ({ ...d, phase: v }))} />
          </>
        )}
        {node.dagType && node.meta && (
          <div className="rounded-lg border border-purple-900/20 bg-black/20 p-2 space-y-1">
            {node.meta.isA && <p className="text-[10px] text-gray-600">is_a: <span className="text-indigo-400">{node.meta.isA}</span></p>}
            {node.meta.role && <p className="text-[10px] text-gray-600">role: {node.meta.role}</p>}
            {node.meta.governs && <p className="text-[10px] text-gray-600">governs: {node.meta.governs}</p>}
            {node.meta.note && <p className="text-[10px] text-gray-700 italic">{node.meta.note}</p>}
          </div>
        )}
        <div className="flex gap-2 pt-1">
          <button onClick={save}
            className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 py-2 text-xs font-bold text-white hover:from-purple-700 hover:to-cyan-700 transition-all">
            Save
          </button>
          <button onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-300 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────

export default function Canvas() {
  const [nodes, setNodes]           = useState([]);
  const [edges, setEdges]           = useState([]);
  const [activePanel, setActivePanel] = useState(null);
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [pendingEdge, setPendingEdge] = useState(null); // { from, to }
  const [daemonStatus, setDaemonStatus]   = useState("checking");
  const [mcpStatus, setMcpStatus]         = useState("checking");
  const [agents, setAgents]   = useState(null);
  const [skills, setSkills]   = useState(null);
  const [bots,   setBots]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [workflows] = useState(DEFAULT_WORKFLOWS);

  const refresh = () => {
    setLoading(true);
    setDaemonStatus("checking");
    setMcpStatus("checking");
    pingDaemon().then(setDaemonStatus);
    Promise.all([
      listAgents().then((d) => { setMcpStatus("online"); setAgents(Array.isArray(d) ? d : []); }),
      listSkills().then((d) => setSkills(Array.isArray(d) ? d : [])),
      listBots().then((d)   => setBots(Array.isArray(d) ? d : [])),
    ]).catch(() => setMcpStatus("offline")).finally(() => setLoading(false));
  };

  useEffect(() => { refresh(); }, []);

  const togglePanel = (id) => setActivePanel((prev) => (prev === id ? null : id));

  const addNode = (item) => {
    setNodes((prev) => [...prev, {
      id:          `${item.type || "node"}-${Date.now()}`,
      type:        item.type || "agent",
      name:        item.name || item.id || "Untitled",
      phase:       item.phase || "Pop",
      x:           60 + Math.random() * Math.max(300, (window.innerWidth - 400) * 0.5),
      y:           60 + Math.random() * Math.max(200, (window.innerHeight - 200) * 0.4),
      sandboxed:   !item.mcp_route && !item.route,
      ...(item.meta        && { meta: item.meta }),
      ...(item.frameIndex  && { frameIndex: item.frameIndex }),
      ...(item.gravityRadius && { gravityRadius: item.gravityRadius }),
    }]);
  };

  const loadDag = ({ nodes: dagNodes, edges: dagEdges }, replace) => {
    if (replace) {
      setNodes(dagNodes);
      setEdges(dagEdges);
    } else {
      const offset = nodes.length > 0 ? 80 : 0;
      setNodes((prev) => [...prev, ...dagNodes.map((n) => ({ ...n, x: n.x + offset, y: n.y + offset }))]);
      setEdges((prev) => [...prev, ...dagEdges]);
    }
  };

  const saveNodeEdit = (id, draft) => {
    setNodes((prev) => prev.map((n) => n.id === id ? { ...n, ...draft } : n));
  };

  const handleConnect = (fromId, toId) => {
    setPendingEdge({ from: fromId, to: toId });
  };

  const confirmRoute = (route) => {
    if (!pendingEdge) return;
    setEdges((prev) => [...prev, {
      id:    `edge-${Date.now()}`,
      from:  pendingEdge.from,
      to:    pendingEdge.to,
      route: route.id,
      label: route.id,
    }]);
    setPendingEdge(null);
  };

  const editingNode = editingNodeId ? nodes.find((n) => n.id === editingNodeId) : null;
  const pendingFrom = pendingEdge ? nodes.find((n) => n.id === pendingEdge.from) : null;
  const pendingTo   = pendingEdge ? nodes.find((n) => n.id === pendingEdge.to)   : null;

  return (
    <div className="fixed inset-0 flex overflow-hidden" style={{ backgroundColor: "#0a0a0f" }}>
      <Toolbar activePanel={activePanel} onToggle={togglePanel} daemonStatus={daemonStatus} />

      {activePanel && (
        <div className="relative z-20 flex h-full flex-col border-r border-purple-900/30 flex-shrink-0" style={{ width: 272, backgroundColor: "#0d0d1a" }}>
          <PanelContent
            panelId={activePanel}
            agents={agents} skills={skills} bots={bots} workflows={workflows}
            loading={loading} daemonStatus={daemonStatus} mcpStatus={mcpStatus}
            onRefresh={refresh} onAddNode={addNode}
            onLoadDag={loadDag} hasNodes={nodes.length > 0}
            onClose={() => setActivePanel(null)}
          />
        </div>
      )}

      {/* Canvas */}
      <div className="relative flex-1 min-w-0">
        <WorkspaceCanvas
          nodes={nodes}
          onNodesChange={setNodes}
          edges={edges}
          onEdgesChange={setEdges}
          onConnect={handleConnect}
          onNodeDoubleClick={setEditingNodeId}
        />

        {/* Node edit overlay */}
        {editingNode && (
          <NodeEditOverlay
            node={editingNode}
            onSave={saveNodeEdit}
            onClose={() => setEditingNodeId(null)}
          />
        )}
      </div>

      {/* Route picker modal */}
      {pendingEdge && (
        <RoutePickerModal
          fromNode={pendingFrom}
          toNode={pendingTo}
          onPick={confirmRoute}
          onCancel={() => setPendingEdge(null)}
        />
      )}
    </div>
  );
}
