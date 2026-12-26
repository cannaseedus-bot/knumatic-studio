import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Terminal,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import { STUDIO_CONFIG } from "../config.js";
import { listAgents, listBots, listSkills, pingDaemon } from "../mcp-client.js";

const TABS = ["agents", "skills", "bots", "settings"];

function StatusDot({ status }) {
  if (status === "checking") return <Loader2 className="h-3 w-3 animate-spin text-gray-400" />;
  if (status === "online") return <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 inline-block" />;
  return <span className="h-2.5 w-2.5 rounded-full bg-red-500 inline-block" />;
}

function ConnectionCard({ icon: Icon, title, addr, status, color }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl border ${status === "online" ? "border-emerald-900/40 bg-emerald-500/5" : status === "offline" ? "border-red-900/40 bg-red-500/5" : "border-purple-900/30 bg-brand-card"} p-4`}>
      <Icon className={`h-5 w-5 shrink-0 ${color}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="truncate font-mono text-xs text-gray-500">{addr}</p>
      </div>
      <StatusDot status={status} />
    </div>
  );
}

function EmptySlot({ label, onAdd }) {
  return (
    <button
      onClick={onAdd}
      className="flex w-full items-center gap-3 rounded-xl border border-dashed border-purple-900/40 p-4 text-left text-sm text-gray-500 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
    >
      <Plus className="h-4 w-4 shrink-0" />
      {label}
    </button>
  );
}

export default function Studio() {
  const [tab, setTab] = useState("agents");
  const [daemonStatus, setDaemonStatus] = useState("checking");
  const [mcpStatus, setMcpStatus] = useState("checking");

  const [agents, setAgents] = useState(null);
  const [skills, setSkills] = useState(null);
  const [bots, setBots] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    pingDaemon().then(setDaemonStatus);

    // Check MCP by attempting to list agents
    listAgents()
      .then((data) => {
        setMcpStatus("online");
        setAgents(Array.isArray(data) ? data : data?.agents || []);
      })
      .catch(() => {
        setMcpStatus("offline");
        setAgents([]);
      });

    listSkills()
      .then((data) => setSkills(Array.isArray(data) ? data : data?.skills || []))
      .catch(() => setSkills([]));

    listBots()
      .then((data) => setBots(Array.isArray(data) ? data : data?.bots || []))
      .catch(() => setBots([]));
  }, []);

  const refresh = () => {
    setDaemonStatus("checking");
    setMcpStatus("checking");
    setAgents(null);
    setSkills(null);
    setBots(null);
    pingDaemon().then(setDaemonStatus);
    listAgents()
      .then((data) => {
        setMcpStatus("online");
        setAgents(Array.isArray(data) ? data : data?.agents || []);
      })
      .catch(() => {
        setMcpStatus("offline");
        setAgents([]);
      });
    listSkills().then((data) => setSkills(Array.isArray(data) ? data : data?.skills || [])).catch(() => setSkills([]));
    listBots().then((data) => setBots(Array.isArray(data) ? data : data?.bots || [])).catch(() => setBots([]));
  };

  return (
    <div className="min-h-screen bg-brand-surface p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden rounded-2xl border border-purple-900/30 bg-brand-sidebar p-6 md:p-10">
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
              Create agents, skills, and bots that connect to your KNUMATIC Daemon and the KUHUL MCP gateway — with local port hosting at <span className="font-mono text-cyan-300 text-sm">localhost:{STUDIO_CONFIG.studioPort}</span>.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setTab("agents")}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 px-6 text-base font-bold text-white hover:from-purple-700 hover:to-cyan-700 transition-all"
              >
                <Plus className="h-4 w-4" />
                New agent
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={refresh}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/5 px-5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/10 transition-all"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh connections
              </button>
            </div>
          </div>
        </section>

        {/* ── Connection status ──────────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ConnectionCard icon={Cpu} title="KNUMATIC Daemon" addr={STUDIO_CONFIG.daemonUrl} status={daemonStatus} color="text-purple-400" />
          <ConnectionCard icon={Wifi} title="MCP Gateway" addr={STUDIO_CONFIG.mcpUrl} status={mcpStatus} color="text-cyan-400" />
          <ConnectionCard icon={Terminal} title="Studio" addr={`localhost:${STUDIO_CONFIG.studioPort}`} status="online" color="text-emerald-400" />
        </div>

        {/* ── Tabs ──────────────────────────────────────────────────────── */}
        <div className="flex gap-1 rounded-xl border border-purple-900/30 bg-brand-card p-1 w-full">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold capitalize transition-all ${tab === t ? "bg-gradient-to-r from-purple-600/80 to-cyan-600/80 text-white" : "text-gray-500 hover:text-gray-200"}`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* ── Agents tab ────────────────────────────────────────────────── */}
        {tab === "agents" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Bot className="h-5 w-5 text-purple-400" /> Agents
              </h2>
              <button className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-600 transition-colors">
                <Plus className="h-3.5 w-3.5" /> New agent
              </button>
            </div>
            {agents === null ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading agents from MCP…
              </div>
            ) : agents.length === 0 ? (
              <EmptySlot label="Create your first agent — define skills, grammar, and routing" onAdd={() => {}} />
            ) : (
              agents.map((a) => (
                <div key={a.id} className="rounded-xl border border-purple-900/30 bg-brand-card p-4">
                  <p className="font-semibold text-white">{a.name || a.id}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{a.description || "No description"}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── Skills tab ────────────────────────────────────────────────── */}
        {tab === "skills" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Zap className="h-5 w-5 text-cyan-400" /> Skills
              </h2>
              <button className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-600 transition-colors">
                <Plus className="h-3.5 w-3.5" /> New skill
              </button>
            </div>
            {skills === null ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading skills…
              </div>
            ) : skills.length === 0 ? (
              <EmptySlot label="Publish a skill route — expose a local endpoint as an MCP tool" onAdd={() => {}} />
            ) : (
              skills.map((s) => (
                <div key={s.id} className="rounded-xl border border-cyan-900/30 bg-brand-card p-4">
                  <p className="font-semibold text-white">{s.name || s.id}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{s.description || "No description"}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── Bots tab ──────────────────────────────────────────────────── */}
        {tab === "bots" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Layers className="h-5 w-5 text-emerald-400" /> Bots
              </h2>
              <button className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition-colors">
                <Plus className="h-3.5 w-3.5" /> New bot
              </button>
            </div>
            {bots === null ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading bots…
              </div>
            ) : bots.length === 0 ? (
              <EmptySlot label="Compose a Basher workflow and publish it as a profile bot" onAdd={() => {}} />
            ) : (
              bots.map((b) => (
                <div key={b.id} className="rounded-xl border border-emerald-900/30 bg-brand-card p-4">
                  <p className="font-semibold text-white">{b.name || b.id}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{b.description || "No description"}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── Settings tab ──────────────────────────────────────────────── */}
        {tab === "settings" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Code2 className="h-5 w-5 text-gray-400" /> Configuration
            </h2>
            <div className="rounded-2xl border border-purple-900/30 bg-brand-card p-6 font-mono text-xs text-gray-300 space-y-1">
              <p><span className="text-gray-500"># .env.local</span></p>
              <p><span className="text-purple-300">VITE_DAEMON_URL</span>=<span className="text-cyan-300">{STUDIO_CONFIG.daemonUrl}</span></p>
              <p><span className="text-purple-300">VITE_MCP_URL</span>=<span className="text-cyan-300">{STUDIO_CONFIG.mcpUrl}</span></p>
              <p><span className="text-purple-300">VITE_KNUMATIC_TOKEN</span>=<span className="text-gray-500">your-api-token-here</span></p>
            </div>
            <p className="text-xs text-gray-500">
              Create a <code className="rounded bg-white/5 px-1 py-0.5 text-cyan-300">.env.local</code> file in the project root to override these defaults. The studio auto-reloads when env vars change.
            </p>
          </div>
        )}

        {/* ── Footer ────────────────────────────────────────────────────── */}
        <footer className="text-center text-xs text-gray-600 py-4">
          KNUMATIC Workflow Studio · <a href="https://knumatic.com" className="text-cyan-700 hover:text-cyan-500">knumatic.com</a>
        </footer>

      </div>
    </div>
  );
}
