import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Bot, CheckCircle2, Code2, Cpu, Download,
  ExternalLink, Github, GitBranch, Layers, Loader2, MessageSquare,
  Plus, RefreshCw, Send, Terminal, Trash2, Wifi, X, Zap,
} from "lucide-react";
import { STUDIO_CONFIG } from "../config.js";
import {
  chatDaemon, createAgent, createBot, deleteSkill,
  listAgents, listBots, listSkills, pingDaemon, publishBot, publishSkill,
} from "../mcp-client.js";

const TABS = ["agents", "skills", "bots", "workflows", "daemon", "settings"];
const PHASES = ["Pop", "Wo", "Yax", "Sek", "Ch'en", "Xul"];
const PHASE_META = {
  Pop:   { pulse: "Pulse",   color: "text-purple-400",  ring: "border-purple-500/40",  bg: "bg-purple-500/10" },
  Wo:    { pulse: "Rise",    color: "text-blue-400",    ring: "border-blue-500/40",    bg: "bg-blue-500/10"   },
  Yax:   { pulse: "Shift",   color: "text-cyan-400",    ring: "border-cyan-500/40",    bg: "bg-cyan-500/10"   },
  Sek:   { pulse: "Warp",    color: "text-violet-400",  ring: "border-violet-500/40",  bg: "bg-violet-500/10" },
  "Ch'en": { pulse: "Lock",  color: "text-amber-400",   ring: "border-amber-500/40",   bg: "bg-amber-500/10"  },
  Xul:   { pulse: "Resolve", color: "text-emerald-400", ring: "border-emerald-500/40", bg: "bg-emerald-500/10"},
};
const PHASE_DESC = {
  Pop:   "Pulse — classification entry, pattern recognition",
  Wo:    "Rise — setup binding, expectation anchoring",
  Yax:   "Shift — derivation and crystallization",
  Sek:   "Warp — analogy collapse, frame closure",
  "Ch'en": "Lock — evidence verification, assertion gate",
  Xul:   "Resolve — emission and output generation",
};

const DEFAULT_WORKFLOWS = [
  { id: "c6-full",    name: "C6 Phase Chain",    phases: ["Pop","Wo","Yax","Sek","Ch'en","Xul"], description: "Full six-phase semantic runtime.",           builtin: true },
  { id: "evidence",   name: "Evidence Loop",      phases: ["Pop","Yax","Ch'en","Xul"],            description: "Accumulate → verify → emit.",                builtin: true },
  { id: "analogy",    name: "Analogy Collapse",   phases: ["Wo","Yax","Sek","Xul"],               description: "Setup → crystallize → collapse → resolve.",  builtin: true },
];

// ── Shared UI ─────────────────────────────────────────────────────────────

function StatusDot({ status }) {
  if (status === "checking") return <Loader2 className="h-3 w-3 animate-spin text-gray-400" />;
  if (status === "online")   return <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 inline-block" />;
  return <span className="h-2.5 w-2.5 rounded-full bg-red-500 inline-block" />;
}

function ConnectionCard({ icon: Icon, title, addr, status, color, action }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl border p-4 ${
      status === "online"  ? "border-emerald-900/40 bg-emerald-500/5" :
      status === "offline" ? "border-red-900/40 bg-red-500/5" :
                             "border-purple-900/30 bg-[#111120]"}`}>
      <Icon className={`h-5 w-5 shrink-0 ${color}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="truncate font-mono text-xs text-gray-500">{addr}</p>
      </div>
      {action && <button onClick={action.fn} className="shrink-0 text-xs text-cyan-400 hover:text-cyan-200 transition-colors">{action.label}</button>}
      <StatusDot status={status} />
    </div>
  );
}

function Field({ label, id, value, onChange, placeholder, required, type = "text" }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
        {label}{required && <span className="ml-1 text-rose-400">*</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-purple-900/30 bg-black/30 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-cyan-500/60 focus:outline-none transition-colors"
      />
    </div>
  );
}

function PhaseSelect({ value, onChange }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Phase</label>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {PHASES.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            title={PHASE_DESC[p]}
            className={`rounded-lg border py-1.5 text-xs font-bold transition-all ${
              value === p
                ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-300"
                : "border-purple-900/30 bg-black/20 text-gray-500 hover:border-purple-500/40 hover:text-gray-300"
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      {value && <p className="text-[11px] text-gray-600">{PHASE_DESC[value]}</p>}
    </div>
  );
}

function FormPanel({ title, color, onCancel, onSubmit, saving, error, children }) {
  return (
    <div className={`rounded-2xl border ${color} bg-black/30 p-5 space-y-4`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <button onClick={onCancel} className="text-gray-500 hover:text-gray-200 transition-colors"><X className="h-4 w-4" /></button>
      </div>
      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>}
      {children}
      <div className="flex gap-2 pt-1">
        <button
          onClick={onSubmit}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white hover:from-purple-700 hover:to-cyan-700 disabled:opacity-50 transition-all"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          {saving ? "Saving…" : "Create"}
        </button>
        <button onClick={onCancel} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-gray-400 hover:text-gray-200 transition-colors">
          Cancel
        </button>
      </div>
    </div>
  );
}

function ItemCard({ children, border }) {
  return (
    <div className={`rounded-xl border ${border} bg-[#111120] p-4 flex items-start justify-between gap-3`}>
      {children}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────

export default function Studio() {
  const [tab, setTab] = useState("agents");
  const [daemonStatus, setDaemonStatus]  = useState("checking");
  const [mcpStatus, setMcpStatus]        = useState("checking");
  const [agents, setAgents] = useState(null);
  const [skills, setSkills] = useState(null);
  const [bots,   setBots]   = useState(null);
  const [workflows, setWorkflows] = useState(DEFAULT_WORKFLOWS);

  // Workflow create
  const [showWfForm,  setShowWfForm]  = useState(false);
  const [wfDraft,     setWfDraft]     = useState({ name: "", description: "", phases: "Pop, Wo, Yax, Sek, Ch'en, Xul" });

  // Create form state
  const [showAgentForm, setShowAgentForm] = useState(false);
  const [showSkillForm, setShowSkillForm] = useState(false);
  const [showBotForm,   setShowBotForm]   = useState(false);

  const [agentDraft, setAgentDraft] = useState({ id: "", name: "", description: "", phase: "Pop", mcp_route: "" });
  const [skillDraft, setSkillDraft] = useState({ id: "", name: "", description: "", route: "", input_schema: "" });
  const [botDraft,   setBotDraft]   = useState({ id: "", name: "", description: "", workflow_id: "" });

  const [savingAgent, setSavingAgent] = useState(false);
  const [savingSkill, setSavingSkill] = useState(false);
  const [savingBot,   setSavingBot]   = useState(false);

  const [agentErr, setAgentErr] = useState("");
  const [skillErr, setSkillErr] = useState("");
  const [botErr,   setBotErr]   = useState("");

  // Daemon chat
  const [chatLog,  setChatLog]  = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy]  = useState(false);
  const chatEndRef = useRef(null);

  // ── Load ──────────────────────────────────────────────────────────────

  const loadAll = () => {
    setDaemonStatus("checking");
    setMcpStatus("checking");
    pingDaemon().then(setDaemonStatus);
    listAgents()
      .then((d) => { setMcpStatus("online"); setAgents(Array.isArray(d) ? d : []); })
      .catch(() => { setMcpStatus("offline"); setAgents([]); });
    listSkills().then((d) => setSkills(Array.isArray(d) ? d : [])).catch(() => setSkills([]));
    listBots().then((d) => setBots(Array.isArray(d) ? d : [])).catch(() => setBots([]));
  };

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatLog]);

  // ── Create handlers ───────────────────────────────────────────────────

  const handleCreateAgent = async () => {
    if (!agentDraft.id.trim()) { setAgentErr("Agent ID is required."); return; }
    setSavingAgent(true); setAgentErr("");
    try {
      const res = await createAgent({ ...agentDraft, id: agentDraft.id.trim() });
      setAgents((prev) => [...(prev || []), res.agent || res]);
      setShowAgentForm(false);
      setAgentDraft({ id: "", name: "", description: "", phase: "Pop", mcp_route: "" });
    } catch (e) { setAgentErr(e.message); }
    finally { setSavingAgent(false); }
  };

  const handleCreateSkill = async () => {
    if (!skillDraft.id.trim()) { setSkillErr("Skill ID is required."); return; }
    setSavingSkill(true); setSkillErr("");
    try {
      const res = await publishSkill({ ...skillDraft, id: skillDraft.id.trim() });
      setSkills((prev) => [...(prev || []), res.skill || res]);
      setShowSkillForm(false);
      setSkillDraft({ id: "", name: "", description: "", route: "", input_schema: "" });
    } catch (e) { setSkillErr(e.message); }
    finally { setSavingSkill(false); }
  };

  const handleCreateBot = async () => {
    if (!botDraft.id.trim()) { setBotErr("Bot ID is required."); return; }
    setSavingBot(true); setBotErr("");
    try {
      const res = await createBot({ ...botDraft, id: botDraft.id.trim(), source: "local" });
      setBots((prev) => [...(prev || []), res.bot || res]);
      setShowBotForm(false);
      setBotDraft({ id: "", name: "", description: "", workflow_id: "" });
    } catch (e) { setBotErr(e.message); }
    finally { setSavingBot(false); }
  };

  // ── Daemon chat ───────────────────────────────────────────────────────

  const sendChat = async () => {
    const text = chatInput.trim();
    if (!text || chatBusy) return;
    setChatInput("");
    setChatLog((l) => [...l, { role: "user", text, ts: Date.now() }]);
    setChatBusy(true);
    try {
      const res = await chatDaemon(text);
      const reply = res?.result?.output || res?.output || res?.conclusion
        || (typeof res === "string" ? res : JSON.stringify(res));
      setChatLog((l) => [...l, { role: "daemon", text: reply, ts: Date.now() }]);
    } catch (e) {
      setChatLog((l) => [...l, { role: "error", text: e.message, ts: Date.now() }]);
    } finally {
      setChatBusy(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#0a0a0f] p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* ── Hero ────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden rounded-2xl border border-purple-900/30 bg-[#0d0d16] p-6 md:p-10">
          <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" aria-hidden="true" />
          <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" aria-hidden="true" />
          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-purple-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              KNUMATIC Workflow Studio · v0.1
            </span>
            <h1 className="text-3xl font-bold leading-[1.1] tracking-tight text-white md:text-5xl">
              Build agents. Run workflows.
              <span className="mt-1 block bg-gradient-to-r from-purple-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                Ship locally.
              </span>
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-gray-300 md:text-lg">
              Create agents, skills, and bots that connect to your KNUMATIC Daemon and the KUHUL MCP gateway.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => { setTab("agents"); setShowAgentForm(true); }}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 px-6 text-base font-bold text-white hover:from-purple-700 hover:to-cyan-700 transition-all"
              >
                <Plus className="h-4 w-4" /> New agent <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={loadAll}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/5 px-5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/10 transition-all"
              >
                <RefreshCw className="h-4 w-4" /> Refresh
              </button>
            </div>
          </div>
        </section>

        {/* ── Connections ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ConnectionCard icon={Cpu} title="KNUMATIC Daemon" addr={STUDIO_CONFIG.daemonUrl} status={daemonStatus} color="text-purple-400"
            action={daemonStatus === "offline" ? { label: "Get daemon →", fn: () => setTab("daemon") } : null} />
          <ConnectionCard icon={Wifi} title="MCP Gateway" addr={STUDIO_CONFIG.mcpUrl} status={mcpStatus} color="text-cyan-400" />
          <ConnectionCard icon={Terminal} title="Studio Server" addr="localhost:7621" status="online" color="text-emerald-400" />
        </div>

        {/* ── Tabs ────────────────────────────────────────────────────── */}
        <div className="flex gap-1 rounded-xl border border-purple-900/30 bg-[#111120] p-1 w-full overflow-x-auto">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 min-w-fit rounded-lg px-3 py-2 text-sm font-semibold capitalize whitespace-nowrap transition-all ${
                tab === t ? "bg-gradient-to-r from-purple-600/80 to-cyan-600/80 text-white" : "text-gray-500 hover:text-gray-200"
              }`}
            >{t}</button>
          ))}
        </div>

        {/* ── Agents tab ──────────────────────────────────────────────── */}
        {tab === "agents" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Bot className="h-5 w-5 text-purple-400" /> Agents
                {agents !== null && <span className="ml-1 text-sm font-normal text-gray-600">({agents.length})</span>}
              </h2>
              <button onClick={() => { setShowAgentForm((v) => !v); setAgentErr(""); }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-600 transition-colors">
                <Plus className="h-3.5 w-3.5" /> New agent
              </button>
            </div>

            {showAgentForm && (
              <FormPanel title="New agent" color="border-purple-900/50" onCancel={() => setShowAgentForm(false)}
                onSubmit={handleCreateAgent} saving={savingAgent} error={agentErr}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Agent ID" id="agent-id" value={agentDraft.id} onChange={(v) => setAgentDraft((d) => ({ ...d, id: v }))} placeholder="gameday-analyst" required />
                  <Field label="Name" id="agent-name" value={agentDraft.name} onChange={(v) => setAgentDraft((d) => ({ ...d, name: v }))} placeholder="GameDay Analyst" />
                </div>
                <Field label="Description" id="agent-desc" value={agentDraft.description} onChange={(v) => setAgentDraft((d) => ({ ...d, description: v }))} placeholder="Analyzes game matchups using V2 signals" />
                <PhaseSelect value={agentDraft.phase} onChange={(v) => setAgentDraft((d) => ({ ...d, phase: v }))} />
                <Field label="MCP Route (optional)" id="agent-mcp" value={agentDraft.mcp_route} onChange={(v) => setAgentDraft((d) => ({ ...d, mcp_route: v }))} placeholder="agents/gameday-analyst" />
              </FormPanel>
            )}

            {agents === null ? (
              <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
            ) : agents.length === 0 && !showAgentForm ? (
              <button onClick={() => setShowAgentForm(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-dashed border-purple-900/40 p-4 text-left text-sm text-gray-500 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors">
                <Plus className="h-4 w-4 shrink-0" /> Create your first agent — define skills, grammar, and routing
              </button>
            ) : (
              agents.map((a) => (
                <ItemCard key={a.id} border="border-purple-900/30">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white">{a.name || a.id}</p>
                      <span className="rounded-full border border-cyan-900/50 bg-cyan-500/5 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-500">{a.phase || "Pop"}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{a.description || "No description"}</p>
                    {a.mcp_route && <p className="text-[11px] font-mono text-purple-400 mt-1">{a.mcp_route}</p>}
                  </div>
                </ItemCard>
              ))
            )}
          </div>
        )}

        {/* ── Skills tab ──────────────────────────────────────────────── */}
        {tab === "skills" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Zap className="h-5 w-5 text-cyan-400" /> Skills
                {skills !== null && <span className="ml-1 text-sm font-normal text-gray-600">({skills.length})</span>}
              </h2>
              <button onClick={() => { setShowSkillForm((v) => !v); setSkillErr(""); }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-600 transition-colors">
                <Plus className="h-3.5 w-3.5" /> New skill
              </button>
            </div>

            {showSkillForm && (
              <FormPanel title="New skill" color="border-cyan-900/50" onCancel={() => setShowSkillForm(false)}
                onSubmit={handleCreateSkill} saving={savingSkill} error={skillErr}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Skill ID" id="skill-id" value={skillDraft.id} onChange={(v) => setSkillDraft((d) => ({ ...d, id: v }))} placeholder="analyze-spread" required />
                  <Field label="Name" id="skill-name" value={skillDraft.name} onChange={(v) => setSkillDraft((d) => ({ ...d, name: v }))} placeholder="Analyze Spread" />
                </div>
                <Field label="Description" id="skill-desc" value={skillDraft.description} onChange={(v) => setSkillDraft((d) => ({ ...d, description: v }))} placeholder="Runs V2 signal analysis on a game spread" />
                <Field label="Local Route (optional)" id="skill-route" value={skillDraft.route} onChange={(v) => setSkillDraft((d) => ({ ...d, route: v }))} placeholder="/api/skills/analyze-spread" />
                <Field label="Input Schema (optional JSON)" id="skill-schema" value={skillDraft.input_schema} onChange={(v) => setSkillDraft((d) => ({ ...d, input_schema: v }))} placeholder='{"game_id":"string"}' />
              </FormPanel>
            )}

            {skills === null ? (
              <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
            ) : skills.length === 0 && !showSkillForm ? (
              <button onClick={() => setShowSkillForm(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-dashed border-cyan-900/40 p-4 text-left text-sm text-gray-500 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors">
                <Plus className="h-4 w-4 shrink-0" /> Publish a skill route — expose a local endpoint as an MCP tool
              </button>
            ) : (
              skills.map((s) => (
                <ItemCard key={s.id} border="border-cyan-900/30">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{s.name || s.id}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{s.description || "No description"}</p>
                    {s.route && <p className="text-[11px] font-mono text-cyan-400 mt-1">{s.route}</p>}
                  </div>
                </ItemCard>
              ))
            )}
          </div>
        )}

        {/* ── Bots tab ────────────────────────────────────────────────── */}
        {tab === "bots" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Layers className="h-5 w-5 text-emerald-400" /> Bots
                {bots !== null && <span className="ml-1 text-sm font-normal text-gray-600">({bots.length})</span>}
              </h2>
              <button onClick={() => { setShowBotForm((v) => !v); setBotErr(""); }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition-colors">
                <Plus className="h-3.5 w-3.5" /> New bot
              </button>
            </div>

            {showBotForm && (
              <FormPanel title="New bot" color="border-emerald-900/50" onCancel={() => setShowBotForm(false)}
                onSubmit={handleCreateBot} saving={savingBot} error={botErr}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Bot ID" id="bot-id" value={botDraft.id} onChange={(v) => setBotDraft((d) => ({ ...d, id: v }))} placeholder="gameday-bot" required />
                  <Field label="Name" id="bot-name" value={botDraft.name} onChange={(v) => setBotDraft((d) => ({ ...d, name: v }))} placeholder="GameDay Bot" />
                </div>
                <Field label="Description" id="bot-desc" value={botDraft.description} onChange={(v) => setBotDraft((d) => ({ ...d, description: v }))} placeholder="Answers game analysis questions using KNUMATIC signals" />
                <Field label="Workflow ID (optional)" id="bot-wf" value={botDraft.workflow_id} onChange={(v) => setBotDraft((d) => ({ ...d, workflow_id: v }))} placeholder="sports-analysis-chain" />
              </FormPanel>
            )}

            {bots === null ? (
              <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
            ) : bots.length === 0 && !showBotForm ? (
              <button onClick={() => setShowBotForm(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-dashed border-emerald-900/40 p-4 text-left text-sm text-gray-500 hover:border-emerald-500/40 hover:text-emerald-300 transition-colors">
                <Plus className="h-4 w-4 shrink-0" /> Compose a Basher workflow and publish it as a profile bot
              </button>
            ) : (
              bots.map((b) => (
                <ItemCard key={b.id} border="border-emerald-900/30">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white">{b.name || b.id}</p>
                      {b.published && <span className="rounded-full border border-emerald-900/50 bg-emerald-500/5 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-400">Published</span>}
                      <span className="rounded-full border border-gray-800 bg-gray-900/40 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-500">{b.source || "local"}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{b.description || "No description"}</p>
                    {b.workflow_id && <p className="text-[11px] font-mono text-emerald-400 mt-1">workflow: {b.workflow_id}</p>}
                  </div>
                  {!b.published && (
                    <button onClick={async () => {
                      await publishBot(b.id);
                      setBots((prev) => prev.map((x) => x.id === b.id ? { ...x, published: true } : x));
                    }} className="shrink-0 rounded-lg border border-emerald-900/40 px-2.5 py-1 text-xs font-bold text-emerald-400 hover:bg-emerald-500/10 transition-colors">
                      Publish
                    </button>
                  )}
                </ItemCard>
              ))
            )}
          </div>
        )}

        {/* ── Workflows tab ───────────────────────────────────────────── */}
        {tab === "workflows" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <GitBranch className="h-5 w-5 text-violet-400" /> Workflows
                <span className="ml-1 text-sm font-normal text-gray-600">({workflows.length})</span>
              </h2>
              <button onClick={() => setShowWfForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-600 transition-colors">
                <Plus className="h-3.5 w-3.5" /> New workflow
              </button>
            </div>

            {showWfForm && (
              <FormPanel title="New workflow" color="border-violet-900/50" onCancel={() => setShowWfForm(false)}
                onSubmit={() => {
                  const phases = wfDraft.phases.split(",").map((p) => p.trim()).filter(Boolean);
                  const id = wfDraft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();
                  setWorkflows((prev) => [...prev, { id, name: wfDraft.name, description: wfDraft.description, phases, builtin: false }]);
                  setShowWfForm(false);
                  setWfDraft({ name: "", description: "", phases: "Pop, Wo, Yax, Sek, Ch'en, Xul" });
                }} saving={false} error="">
                <Field label="Name" id="wf-name" value={wfDraft.name} onChange={(v) => setWfDraft((d) => ({ ...d, name: v }))} placeholder="Evidence Loop" required />
                <Field label="Description" id="wf-desc" value={wfDraft.description} onChange={(v) => setWfDraft((d) => ({ ...d, description: v }))} placeholder="Pop → Yax → Ch'en → Xul accumulation" />
                <Field label="Phase chain (comma-separated)" id="wf-phases" value={wfDraft.phases} onChange={(v) => setWfDraft((d) => ({ ...d, phases: v }))} placeholder="Pop, Yax, Ch'en, Xul" />
              </FormPanel>
            )}

            <div className="space-y-3">
              {workflows.map((wf) => (
                <div key={wf.id} className="rounded-xl border border-violet-900/30 bg-[#111120] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-white">{wf.name}</p>
                        {wf.builtin && (
                          <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-300">Built-in</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{wf.description}</p>
                    </div>
                    {!wf.builtin && (
                      <button onClick={() => setWorkflows((p) => p.filter((w) => w.id !== wf.id))}
                        className="shrink-0 text-gray-600 hover:text-red-400 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {wf.phases.map((phase, i) => {
                      const m = PHASE_META[phase] || PHASE_META["Pop"];
                      return (
                        <React.Fragment key={phase + i}>
                          <span className={`inline-flex items-center gap-1 rounded-lg border ${m.ring} ${m.bg} px-2.5 py-1 text-xs font-bold ${m.color}`}>
                            {phase}
                            <span className="opacity-60 text-[10px]">{m.pulse}</span>
                          </span>
                          {i < wf.phases.length - 1 && <ArrowRight className="h-3 w-3 text-gray-600" />}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Phase reference */}
            <div className="rounded-2xl border border-purple-900/20 bg-[#0d0d14] p-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-600">C6 Phase Reference</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PHASES.map((p) => {
                  const m = PHASE_META[p];
                  return (
                    <div key={p} className={`rounded-xl border ${m.ring} ${m.bg} p-3`}>
                      <div className={`text-sm font-bold ${m.color}`}>{p}</div>
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mt-0.5">{m.pulse}</div>
                      <p className="text-[10px] text-gray-600 mt-1 leading-relaxed">{PHASE_DESC[p]?.split("—")[1]?.trim()}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── Daemon tab ──────────────────────────────────────────────── */}
        {tab === "daemon" && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Cpu className="h-5 w-5 text-purple-400" /> KNUMATIC Daemon
            </h2>

            {/* Status + links */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={`rounded-2xl border p-5 ${daemonStatus === "online" ? "border-emerald-900/40 bg-emerald-500/5" : "border-red-900/30 bg-red-500/5"}`}>
                <div className="flex items-center gap-2 mb-2">
                  <StatusDot status={daemonStatus} />
                  <span className="text-sm font-bold text-white">
                    {daemonStatus === "online" ? "Daemon online" : daemonStatus === "checking" ? "Checking…" : "Daemon offline"}
                  </span>
                </div>
                <p className="text-xs text-gray-500 font-mono">{STUDIO_CONFIG.daemonUrl}</p>
                {daemonStatus === "offline" && (
                  <p className="text-xs text-red-300 mt-2">Start the daemon: <span className="font-mono">knumatic-daemon.exe --knumatic-corpus --http 9032</span></p>
                )}
              </div>
              <div className="rounded-2xl border border-purple-900/30 bg-[#111120] p-5 space-y-3">
                <p className="text-sm font-bold text-white">Get the daemon</p>
                <a href="https://github.com/cannaseedus-bot/knumatic-daemon" target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 text-xs text-cyan-400 hover:text-cyan-200 transition-colors">
                  <ExternalLink className="h-3.5 w-3.5" /> github.com/cannaseedus-bot/knumatic-daemon
                </a>
                <div className="rounded-lg border border-white/5 bg-black/40 px-3 py-2 font-mono text-[11px] text-gray-400 space-y-0.5">
                  <p><span className="text-gray-600">$</span> git clone https://github.com/cannaseedus-bot/knumatic-daemon</p>
                  <p><span className="text-gray-600">$</span> cd knumatic-daemon &amp;&amp; build.bat</p>
                  <p><span className="text-gray-600">$</span> knumatic-daemon.exe --knumatic-corpus --http 9032</p>
                </div>
              </div>
            </div>

            {/* Chat interface */}
            <div className="rounded-2xl border border-purple-900/30 bg-[#0d0d16] overflow-hidden">
              <div className="flex items-center gap-2 border-b border-purple-900/20 px-5 py-3">
                <MessageSquare className="h-4 w-4 text-purple-400" />
                <span className="text-sm font-bold text-white">Daemon chat</span>
                <span className="ml-auto text-xs text-gray-600">Natural-language commands → KNUMATIC Daemon on port 9032</span>
              </div>

              <div className="h-72 overflow-y-auto px-5 py-4 space-y-3 scroll-smooth">
                {chatLog.length === 0 && (
                  <p className="text-xs text-gray-600 text-center pt-10">
                    Try: "create agent for gameday" · "deploy skill analytics" · "show grammar" · "status"
                  </p>
                )}
                {chatLog.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                      msg.role === "user"   ? "bg-purple-600/40 text-white" :
                      msg.role === "error"  ? "border border-red-500/30 bg-red-500/10 text-red-300" :
                                              "border border-cyan-900/30 bg-cyan-500/5 text-cyan-100"
                    }`}>
                      {msg.role === "daemon" && <p className="text-[10px] font-bold uppercase tracking-wide text-cyan-500 mb-1">DAEMON</p>}
                      <p className="font-mono text-xs leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </div>
                ))}
                {chatBusy && (
                  <div className="flex justify-start">
                    <div className="rounded-xl border border-cyan-900/30 bg-cyan-500/5 px-3 py-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="border-t border-purple-900/20 p-4 flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendChat()}
                  placeholder={daemonStatus === "online" ? "create agent for gameday…" : "Daemon offline — start it first"}
                  disabled={daemonStatus !== "online" || chatBusy}
                  className="flex-1 rounded-xl border border-purple-900/30 bg-black/30 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-cyan-500/60 focus:outline-none disabled:opacity-40 transition-colors"
                />
                <button
                  onClick={sendChat}
                  disabled={!chatInput.trim() || daemonStatus !== "online" || chatBusy}
                  className="rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 px-4 py-2 text-sm font-bold text-white hover:from-purple-700 hover:to-cyan-700 disabled:opacity-40 transition-all"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Settings tab ────────────────────────────────────────────── */}
        {tab === "settings" && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Code2 className="h-5 w-5 text-gray-400" /> Configuration
            </h2>

            <div className="rounded-2xl border border-purple-900/30 bg-[#111120] p-6 font-mono text-xs text-gray-300 space-y-1">
              <p className="text-gray-600"># .env.local — create in project root</p>
              <p><span className="text-purple-300">VITE_DAEMON_URL</span>=<span className="text-cyan-300">{STUDIO_CONFIG.daemonUrl}</span></p>
              <p><span className="text-purple-300">VITE_MCP_URL</span>=<span className="text-cyan-300">{STUDIO_CONFIG.mcpUrl}</span></p>
              <p><span className="text-purple-300">VITE_KNUMATIC_TOKEN</span>=<span className="text-gray-600">your-api-token-here</span></p>
            </div>

            <div className="rounded-2xl border border-purple-900/30 bg-[#111120] p-6 space-y-4">
              <p className="text-sm font-bold text-white">GitHub repositories</p>
              {[
                { label: "knumatic-studio", url: "https://github.com/cannaseedus-bot/knumatic-studio", desc: "This app — Vite/React thin client + Express server" },
                { label: "knumatic-daemon", url: "https://github.com/cannaseedus-bot/knumatic-daemon", desc: "KNUMATIC Workflow Daemon — C++ KUHUL/XCFE engine" },
              ].map(({ label, url, desc }) => (
                <a key={label} href={url} target="_blank" rel="noreferrer"
                  className="flex items-start gap-3 rounded-xl border border-white/5 bg-black/20 p-3 hover:border-cyan-500/30 transition-colors group">
                  <ExternalLink className="h-4 w-4 mt-0.5 shrink-0 text-gray-500 group-hover:text-cyan-400 transition-colors" />
                  <div>
                    <p className="text-sm font-semibold text-white group-hover:text-cyan-200 transition-colors">{label}</p>
                    <p className="text-xs text-gray-500">{desc}</p>
                    <p className="text-[11px] font-mono text-gray-600 mt-0.5">{url}</p>
                  </div>
                </a>
              ))}
            </div>

            <div className="rounded-2xl border border-purple-900/30 bg-[#111120] p-6 space-y-2">
              <p className="text-sm font-bold text-white">Quick start</p>
              <div className="rounded-xl border border-white/5 bg-black/40 px-4 py-3 font-mono text-xs text-gray-400 space-y-0.5">
                <p className="text-gray-600"># 1. Clone and start the studio</p>
                <p>git clone https://github.com/cannaseedus-bot/knumatic-studio</p>
                <p>cd knumatic-studio && npm install && npm start</p>
                <p className="mt-2 text-gray-600"># 2. Clone, build, and start the daemon</p>
                <p>git clone https://github.com/cannaseedus-bot/knumatic-daemon</p>
                <p>cd knumatic-daemon && build.bat</p>
                <p>knumatic-daemon.exe --knumatic-corpus --http 9032</p>
              </div>
            </div>
          </div>
        )}

        <footer className="text-center text-xs text-gray-700 py-4">
          KNUMATIC Workflow Studio · <a href="https://knumatic.com" className="text-cyan-800 hover:text-cyan-600">knumatic.com</a>
        </footer>

      </div>
    </div>
  );
}
