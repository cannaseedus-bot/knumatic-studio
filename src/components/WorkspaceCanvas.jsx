import React, { useEffect, useRef, useState } from "react";
import {
  Atom, Bot, Braces, Calculator, Cpu, Film, GitBranch,
  Layers, MessageCircle, Network, Package, Search, Server, X, Zap,
} from "lucide-react";

// ── Node type registry ────────────────────────────────────────────────────

const TYPE_META = {
  agent:    { icon: Bot,           border: "border-cyan-500/60",    bg: "bg-cyan-500/10",    text: "text-cyan-400",    label: "Agent"       },
  skill:    { icon: Zap,           border: "border-violet-500/60",  bg: "bg-violet-500/10",  text: "text-violet-400",  label: "Skill"       },
  bot:      { icon: Cpu,           border: "border-emerald-500/60", bg: "bg-emerald-500/10", text: "text-emerald-400", label: "Bot"         },
  workflow: { icon: GitBranch,     border: "border-purple-500/60",  bg: "bg-purple-500/10",  text: "text-purple-400",  label: "Workflow"    },
  class:    { icon: Braces,        border: "border-amber-500/70",   bg: "bg-amber-500/10",   text: "text-amber-300",   label: "@class"      },
  term:     { icon: Package,       border: "border-blue-500/60",    bg: "bg-blue-500/10",    text: "text-blue-400",    label: "@term"       },
  phase:    { icon: Network,       border: "border-purple-500/60",  bg: "bg-purple-500/10",  text: "text-purple-300",  label: "phase"       },
  domain:   { icon: Layers,        border: "border-gray-500/40",    bg: "bg-gray-500/8",     text: "text-gray-400",    label: "@domain"     },
  category: { icon: Braces,        border: "border-violet-500/50",  bg: "bg-violet-500/8",   text: "text-violet-300",  label: "@cat"        },
  research: { icon: Search,        border: "border-teal-500/60",    bg: "bg-teal-500/10",    text: "text-teal-400",    label: "Research"    },
  mcp:      { icon: Server,        border: "border-indigo-500/60",  bg: "bg-indigo-500/10",  text: "text-indigo-400",  label: "MCP Tool"    },
  mml:      { icon: Calculator,    border: "border-amber-500/60",   bg: "bg-amber-500/10",   text: "text-amber-400",   label: "MML"         },
  aiml:     { icon: MessageCircle, border: "border-sky-500/60",     bg: "bg-sky-500/10",     text: "text-sky-400",     label: "AIML"        },
  svg3d:    { icon: Film,          border: "border-rose-500/60",    bg: "bg-rose-500/10",    text: "text-rose-400",    label: "SVG3D Frame" },
};

const PHASE_PILL = {
  "Pop":   "bg-purple-500/20 text-purple-300",
  "Wo":    "bg-blue-500/20 text-blue-300",
  "Yax":   "bg-cyan-500/20 text-cyan-300",
  "Sek":   "bg-violet-500/20 text-violet-300",
  "Ch'en": "bg-amber-500/20 text-amber-300",
  "Chen":  "bg-amber-500/20 text-amber-300",
  "Xul":   "bg-emerald-500/20 text-emerald-300",
};

const EDGE_COLORS = {
  is_a:          "#6366f1", lives_in:   "#0ea5e9",  performs:   "#10b981",
  has_attribute: "#f59e0b", causes:     "#ef4444",  before:     "#a78bfa",
  precedes:      "#22d3ee", graph:      "#6366f1",  phase:      "#22d3ee",
  fs:            "#10b981", llm:        "#a78bfa",  math:       "#f59e0b",
  ts:            "#0ea5e9", runner:     "#ef4444",  default:    "#6366f1",
  requires:      "#f97316", produces:   "#84cc16",  related_to: "#22d3ee",
  research:      "#2dd4bf", mcp:        "#818cf8",
};

function edgeColor(label) {
  if (!label) return EDGE_COLORS.default;
  for (const [key, col] of Object.entries(EDGE_COLORS)) {
    if (label.includes(key)) return col;
  }
  return EDGE_COLORS.default;
}

// ── Gravity well node ─────────────────────────────────────────────────────

function GravityNode({ node, sel, onPointerDown, onPointerMove, onPointerUp, onDoubleClick, onRemove, onConnect }) {
  const SIZE = 128;
  const HALF = SIZE / 2;
  return (
    <div
      data-node-id={node.id}
      style={{ position: "absolute", left: node.x, top: node.y, width: SIZE, height: SIZE, zIndex: sel ? 20 : 2, touchAction: "none" }}
      className="group"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
    >
      {/* Outer pulse ring */}
      <div
        className="absolute inset-0 rounded-full border border-purple-500/20 animate-pulse"
        style={{ background: "radial-gradient(circle, rgba(168,85,247,0.08) 0%, transparent 70%)" }}
      />
      {/* Middle ring */}
      <div className="absolute inset-4 rounded-full border border-purple-500/30" />
      {/* Core */}
      <div
        className="absolute inset-10 rounded-full border border-purple-400/60 flex items-center justify-center cursor-grab active:cursor-grabbing"
        style={{ background: "radial-gradient(circle, rgba(168,85,247,0.35) 0%, rgba(88,28,135,0.2) 60%, transparent 100%)" }}
      >
        <Atom className="h-5 w-5 text-purple-400" />
      </div>
      {/* Label */}
      <p className="absolute -bottom-5 left-0 right-0 text-center text-[10px] font-semibold text-purple-400 truncate px-1">
        {node.name || "Gravity Well"}
      </p>
      {/* Close */}
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full border border-purple-900/40 bg-[#0a0a0f] text-gray-700 hover:text-gray-300 flex items-center justify-center transition-colors"
      >
        <X className="h-2.5 w-2.5" />
      </button>
      {/* Connect port */}
      <div
        className="absolute right-0 top-1/2 -translate-y-1/2 h-4 w-4 cursor-crosshair rounded-full border-2 border-purple-500/60 bg-[#0a0a0f] opacity-0 group-hover:opacity-100 transition-opacity hover:border-cyan-400 hover:bg-cyan-400/10"
        title="Drag to connect"
        onPointerDown={(e) => { e.stopPropagation(); onConnect(e); }}
      />
    </div>
  );
}

// ── WorkspaceCanvas ────────────────────────────────────────────────────────

export default function WorkspaceCanvas({ nodes, onNodesChange, edges = [], onEdgesChange, onConnect, onNodeDoubleClick }) {
  const containerRef = useRef(null);
  const dragRef      = useRef(null);
  const connectRef   = useRef(null);
  const nodesRef     = useRef(nodes);
  nodesRef.current   = nodes;

  const [selectedId, setSelectedId]   = useState(null);
  const [connectFrom, setConnectFrom] = useState(null);
  const [connectCursor, setConnectCursor] = useState({ x: 0, y: 0 });
  const [menu, setMenu] = useState(null);

  // ── Gravity well physics (20fps, pauses during drag) ──────────────────

  useEffect(() => {
    let raf;
    let lastTick = 0;
    const tick = (time) => {
      if (time - lastTick >= 50) { // ~20fps
        lastTick = time;
        if (!dragRef.current && !connectRef.current) {
          const hasWells = nodesRef.current.some((n) => n.type === "gravity");
          if (hasWells) {
            onNodesChange((prev) => {
              const wells = prev.filter((n) => n.type === "gravity");
              let changed = false;
              const next = prev.map((n) => {
                if (n.type === "gravity") return n;
                let { x, y } = n;
                for (const w of wells) {
                  const wx = w.x + 64, wy = w.y + 64;
                  const nx = x + 96,   ny = y + 36;
                  const dx = wx - nx,  dy = wy - ny;
                  const dist = Math.sqrt(dx * dx + dy * dy);
                  const radius = w.gravityRadius || 300;
                  if (dist < radius && dist > 20) {
                    const force = 0.0012 * (1 - dist / radius);
                    x += dx * force;
                    y += dy * force;
                    changed = true;
                  }
                }
                return changed ? { ...n, x, y } : n;
              });
              return changed ? next : prev;
            });
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Node drag ──────────────────────────────────────────────────────────

  const startDrag = (e, node) => {
    if (e.button !== 0 || connectRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { nodeId: node.id, startX: e.clientX, startY: e.clientY, ox: node.x, oy: node.y };
    setSelectedId(node.id);
  };

  const onNodeMove = (e, nodeId) => {
    const d = dragRef.current;
    if (!d || d.nodeId !== nodeId) return;
    onNodesChange((prev) =>
      prev.map((n) => n.id === nodeId ? { ...n, x: d.ox + (e.clientX - d.startX), y: d.oy + (e.clientY - d.startY) } : n)
    );
  };

  const endNodeDrag = (nodeId) => {
    if (dragRef.current?.nodeId === nodeId) dragRef.current = null;
  };

  // ── Connect interaction ────────────────────────────────────────────────

  const startConnect = (e, nodeId) => {
    e.stopPropagation();
    const rect = containerRef.current.getBoundingClientRect();
    connectRef.current = { nodeId, rect };
    setConnectFrom(nodeId);
    setConnectCursor({ x: e.clientX - rect.left, y: e.clientY - rect.top });

    const onMove = (me) => {
      const r = connectRef.current?.rect;
      if (!r) return;
      setConnectCursor({ x: me.clientX - r.left, y: me.clientY - r.top });
    };

    const onUp = (me) => {
      const r = connectRef.current?.rect;
      if (r) {
        const px = me.clientX - r.left;
        const py = me.clientY - r.top;
        const target = nodesRef.current.find(
          (n) => n.id !== connectRef.current.nodeId && px >= n.x && px <= n.x + 192 && py >= n.y && py <= n.y + 110
        );
        if (target && onConnect) onConnect(connectRef.current.nodeId, target.id);
      }
      setConnectFrom(null);
      connectRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // ── Utils ──────────────────────────────────────────────────────────────

  const removeNode = (id) => {
    onNodesChange((prev) => prev.filter((n) => n.id !== id));
    if (onEdgesChange) onEdgesChange((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    setMenu({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const addAtMenu = (type) => {
    const meta = TYPE_META[type] || TYPE_META.agent;
    const id = `${type}-${Date.now()}`;
    const extra = type === "gravity" ? { gravityRadius: 300 } : type === "svg3d" ? { frameIndex: 1 } : {};
    onNodesChange((prev) => [...prev, {
      id, type, name: `New ${meta.label}`,
      phase: "Pop", x: menu.x - 96, y: menu.y - 36,
      sandboxed: true, ...extra,
    }]);
    setMenu(null);
  };

  const getCenter = (n) => ({ x: n.x + 96, y: n.y + 40 });

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none"
      style={{
        backgroundColor: "#0a0a0f",
        backgroundImage: "radial-gradient(circle, #1f1f35 1px, transparent 1px)",
        backgroundSize: "24px 24px",
        cursor: connectFrom ? "crosshair" : "default",
      }}
      onClick={() => { setSelectedId(null); setMenu(null); }}
      onContextMenu={handleContextMenu}
    >
      {/* Edge + connect-preview SVG */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 0 }}>
        <defs>
          {Object.entries(EDGE_COLORS).map(([key, color]) => (
            <marker key={key} id={`arr-${key}`} markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill={`${color}99`} />
            </marker>
          ))}
        </defs>

        {edges.map((ed) => {
          const f = nodes.find((n) => n.id === ed.from);
          const t = nodes.find((n) => n.id === ed.to);
          if (!f || !t) return null;
          const fc = getCenter(f), tc = getCenter(t);
          const mx = (fc.x + tc.x) / 2, my = (fc.y + tc.y) / 2;
          const col = edgeColor(ed.label || ed.route || "");
          const colorKey = Object.entries(EDGE_COLORS).find(([, c]) => c === col)?.[0] || "default";
          return (
            <g key={ed.id}>
              <path
                d={`M ${fc.x} ${fc.y} C ${mx} ${fc.y}, ${mx} ${tc.y}, ${tc.x} ${tc.y}`}
                fill="none" stroke={col} strokeWidth="1.5" strokeDasharray="5 3"
                opacity="0.55" markerEnd={`url(#arr-${colorKey})`}
              />
              {(ed.label || ed.route) && (
                <g transform={`translate(${mx}, ${my})`}>
                  <rect x="-28" y="-8" width="56" height="14" rx="4" fill="#0d0d1a" opacity="0.88" />
                  <text x="0" y="4" textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="600" fill={col} opacity="0.9">
                    {(ed.label || ed.route || "").split("://").pop()?.split("/").slice(-2).join("/")}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {connectFrom && (() => {
          const src = nodes.find((n) => n.id === connectFrom);
          if (!src) return null;
          const fc = getCenter(src);
          return (
            <line
              x1={fc.x} y1={fc.y}
              x2={connectCursor.x} y2={connectCursor.y}
              stroke="#6366f1" strokeWidth="1.5" strokeDasharray="4 2" opacity="0.7"
            />
          );
        })()}
      </svg>

      {/* Nodes */}
      {nodes.map((node) => {
        const sel = node.id === selectedId;

        // Gravity well — special circular rendering
        if (node.type === "gravity") {
          return (
            <GravityNode
              key={node.id}
              node={node}
              sel={sel}
              onPointerDown={(e) => startDrag(e, node)}
              onPointerMove={(e) => onNodeMove(e, node.id)}
              onPointerUp={() => endNodeDrag(node.id)}
              onDoubleClick={(e) => { e.stopPropagation(); onNodeDoubleClick?.(node.id); }}
              onRemove={() => removeNode(node.id)}
              onConnect={(e) => startConnect(e, node.id)}
            />
          );
        }

        const meta = TYPE_META[node.type] || TYPE_META.agent;
        const Icon = meta.icon;
        const isDag = ["class", "term", "domain", "category", "phase"].includes(node.type);
        const isTool = node.type === "mcp";
        const isAiml = node.type === "aiml";
        const isMml  = node.type === "mml";
        const isSvg3d = node.type === "svg3d";

        return (
          <div
            key={node.id}
            data-node-id={node.id}
            style={{ position: "absolute", left: node.x, top: node.y, zIndex: sel ? 20 : 2, touchAction: "none" }}
            className={`group relative w-48 rounded-2xl border-2 ${meta.border} ${meta.bg} cursor-grab active:cursor-grabbing ${
              sel ? "shadow-xl shadow-purple-900/50 ring-2 ring-cyan-500/50" : "shadow-md shadow-black/60"
            } transition-shadow`}
            onPointerDown={(e) => startDrag(e, node)}
            onPointerMove={(e) => onNodeMove(e, node.id)}
            onPointerUp={() => endNodeDrag(node.id)}
            onDoubleClick={(e) => { e.stopPropagation(); onNodeDoubleClick?.(node.id); }}
          >
            <div className="flex items-start gap-2 p-3">
              <div className={`mt-0.5 flex-shrink-0 rounded-lg p-1.5 ${meta.bg}`}>
                <Icon className={`h-3.5 w-3.5 ${meta.text}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white leading-tight">{node.name || "Untitled"}</p>
                <p className={`text-[10px] font-semibold ${meta.text}`}>{meta.label}</p>
              </div>
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); removeNode(node.id); }}
                className="flex-shrink-0 rounded p-0.5 text-gray-700 hover:bg-white/10 hover:text-gray-300 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            {/* Phase/sandbox pills — non-DAG, non-tool nodes */}
            {!isDag && !isTool && !isAiml && !isMml && (node.phase || node.sandboxed) && (
              <div className="flex flex-wrap gap-1 px-3 pb-2.5">
                {node.phase && (
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PHASE_PILL[node.phase] || "bg-gray-700/60 text-gray-400"}`}>
                    {node.phase}
                  </span>
                )}
                {node.sandboxed && (
                  <span className="rounded border border-orange-500/20 px-1.5 py-0.5 text-[10px] font-semibold bg-orange-500/15 text-orange-400">
                    sandbox
                  </span>
                )}
              </div>
            )}

            {/* SVG3D frame badge */}
            {isSvg3d && (
              <div className="px-3 pb-2.5 flex items-center gap-1.5">
                <span className="rounded border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-400">
                  frame {node.frameIndex ?? "?"}
                </span>
                {node.phase && (
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PHASE_PILL[node.phase] || "bg-gray-700/60 text-gray-400"}`}>
                    {node.phase}
                  </span>
                )}
              </div>
            )}

            {/* DAG metadata */}
            {isDag && node.meta && (
              <div className="px-3 pb-2.5 space-y-1">
                {node.meta.isA && <span className="inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-500/15 text-indigo-300">is_a: {node.meta.isA}</span>}
                {node.meta.role && <p className="text-[10px] text-gray-600 truncate">{node.meta.role}</p>}
                {node.meta.subtypes && node.meta.subtypes.length > 0 && <p className="text-[10px] text-amber-600/80 truncate">{node.meta.subtypes.join(" · ")}</p>}
                {node.meta.layer && <span className="inline-flex rounded px-1.5 py-0.5 text-[9px] font-semibold bg-gray-700/40 text-gray-500">{node.meta.layer}</span>}
              </div>
            )}

            {/* MCP tool metadata */}
            {isTool && node.meta && (
              <div className="px-3 pb-2.5 space-y-1">
                {node.meta.route && <p className="font-mono text-[9px] text-indigo-400/80 truncate">{node.meta.route}</p>}
                {node.meta.kind && <span className="inline-flex rounded px-1.5 py-0.5 text-[9px] font-semibold bg-indigo-500/15 text-indigo-300">{node.meta.kind}</span>}
                {node.meta.note && <p className="text-[9px] text-gray-700 truncate">{node.meta.note}</p>}
              </div>
            )}

            {/* AIML rule metadata */}
            {isAiml && node.meta && (
              <div className="px-3 pb-2.5 space-y-1">
                {node.meta.phase && (
                  <span className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold ${PHASE_PILL[node.meta.phase] || "bg-gray-700/60 text-gray-400"}`}>
                    {node.meta.phase}
                  </span>
                )}
                {node.meta.template && (
                  <p className="text-[9px] text-gray-600 line-clamp-2">{node.meta.template?.slice(0, 80)}…</p>
                )}
              </div>
            )}

            {/* MML formula */}
            {isMml && node.meta?.expression && (
              <div className="px-3 pb-2.5">
                <p className="font-mono text-[10px] text-amber-400/80 truncate">{node.meta.expression}</p>
              </div>
            )}

            {/* Connection port */}
            <div
              className="absolute -right-2 top-1/2 -translate-y-1/2 h-4 w-4 cursor-crosshair rounded-full border-2 border-purple-500/60 bg-[#0a0a0f] opacity-0 group-hover:opacity-100 transition-opacity hover:border-cyan-400 hover:bg-cyan-400/10"
              title="Drag to connect"
              onPointerDown={(e) => { e.stopPropagation(); startConnect(e, node.id); }}
            />
          </div>
        );
      })}

      {/* Empty state */}
      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
          <Layers className="h-12 w-12 text-purple-900/30" />
          <p className="text-sm font-semibold text-gray-700">Canvas is empty</p>
          <p className="text-xs text-gray-800">Right-click to add  ·  Toolbar to load a grammar  ·  Hover a node to see its connect port</p>
        </div>
      )}

      {/* Context menu */}
      {menu && (
        <div
          className="absolute z-50 overflow-hidden rounded-2xl border border-purple-900/40 bg-[#0d0d1a]/95 shadow-2xl backdrop-blur-sm"
          style={{ left: menu.x, top: menu.y, minWidth: 170 }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="border-b border-purple-900/30 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-600">Add Node</p>
          {["agent", "skill", "bot", "workflow", "research", "mcp", "mml", "aiml", "svg3d", "gravity"].map((type) => {
            const m = TYPE_META[type] || TYPE_META.agent;
            const Icon = m.icon;
            return (
              <button key={type} className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:bg-purple-500/10 hover:text-white transition-colors" onClick={() => addAtMenu(type)}>
                <Icon className={`h-3.5 w-3.5 ${m.text}`} /> {m.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
