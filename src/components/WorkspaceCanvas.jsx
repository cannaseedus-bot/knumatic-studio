import React, { useRef, useState } from "react";
import { Bot, Cpu, GitBranch, Layers, X, Zap } from "lucide-react";

const TYPE_META = {
  agent:    { icon: Bot,       border: "border-cyan-500/60",    bg: "bg-cyan-500/10",    text: "text-cyan-400",    label: "Agent"    },
  skill:    { icon: Zap,       border: "border-violet-500/60",  bg: "bg-violet-500/10",  text: "text-violet-400",  label: "Skill"    },
  bot:      { icon: Cpu,       border: "border-emerald-500/60", bg: "bg-emerald-500/10", text: "text-emerald-400", label: "Bot"      },
  workflow: { icon: GitBranch, border: "border-purple-500/60",  bg: "bg-purple-500/10",  text: "text-purple-400",  label: "Workflow" },
};

const PHASE_PILL = {
  "Pop":   "bg-purple-500/20 text-purple-300",
  "Wo":    "bg-blue-500/20 text-blue-300",
  "Yax":   "bg-cyan-500/20 text-cyan-300",
  "Sek":   "bg-violet-500/20 text-violet-300",
  "Ch'en": "bg-amber-500/20 text-amber-300",
  "Xul":   "bg-emerald-500/20 text-emerald-300",
};

export default function WorkspaceCanvas({ nodes, onNodesChange }) {
  const containerRef = useRef(null);
  const dragRef = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [edges, setEdges] = useState([]);
  const [menu, setMenu] = useState(null);

  const removeNode = (id) => {
    onNodesChange((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const startDrag = (e, node) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { nodeId: node.id, startX: e.clientX, startY: e.clientY, ox: node.x, oy: node.y };
    setSelectedId(node.id);
  };

  const onMove = (e, nodeId) => {
    const d = dragRef.current;
    if (!d || d.nodeId !== nodeId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    onNodesChange((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, x: d.ox + dx, y: d.oy + dy } : n))
    );
  };

  const endDrag = (nodeId) => {
    if (dragRef.current?.nodeId === nodeId) dragRef.current = null;
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    setMenu({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const addAtMenu = (type) => {
    const meta = TYPE_META[type] || TYPE_META.agent;
    const id = `${type}-${Date.now()}`;
    onNodesChange((prev) => [
      ...prev,
      { id, type, name: `New ${meta.label}`, phase: "Pop", x: menu.x - 96, y: menu.y - 36, sandboxed: true },
    ]);
    setMenu(null);
  };

  const getCenter = (n) => ({ x: n.x + 96, y: n.y + 40 });

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none"
      style={{
        backgroundColor: "#0a0a0f",
        backgroundImage: "radial-gradient(circle, #1f1f35 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
      onClick={() => { setSelectedId(null); setMenu(null); }}
      onContextMenu={handleContextMenu}
    >
      {/* Edges */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 0 }}>
        <defs>
          <marker id="kn-arrow" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#6366f155" />
          </marker>
        </defs>
        {edges.map((ed) => {
          const f = nodes.find((n) => n.id === ed.from);
          const t = nodes.find((n) => n.id === ed.to);
          if (!f || !t) return null;
          const fc = getCenter(f), tc = getCenter(t);
          const mx = (fc.x + tc.x) / 2;
          return (
            <path
              key={ed.id}
              d={`M ${fc.x} ${fc.y} C ${mx} ${fc.y}, ${mx} ${tc.y}, ${tc.x} ${tc.y}`}
              fill="none"
              stroke="#6366f1"
              strokeWidth="1.5"
              strokeDasharray="5 3"
              opacity="0.5"
              markerEnd="url(#kn-arrow)"
            />
          );
        })}
      </svg>

      {/* Nodes */}
      {nodes.map((node) => {
        const meta = TYPE_META[node.type] || TYPE_META.agent;
        const Icon = meta.icon;
        const sel = node.id === selectedId;
        return (
          <div
            key={node.id}
            style={{ position: "absolute", left: node.x, top: node.y, zIndex: sel ? 20 : 2, touchAction: "none" }}
            className={`w-48 rounded-2xl border-2 ${meta.border} ${meta.bg} cursor-grab active:cursor-grabbing ${
              sel ? "shadow-xl shadow-purple-900/50 ring-2 ring-cyan-500/50" : "shadow-md shadow-black/60"
            } transition-shadow`}
            onPointerDown={(e) => startDrag(e, node)}
            onPointerMove={(e) => onMove(e, node.id)}
            onPointerUp={() => endDrag(node.id)}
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
            {(node.phase || node.sandboxed) && (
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
          </div>
        );
      })}

      {/* Empty state hint */}
      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
          <Layers className="h-12 w-12 text-purple-900/30" />
          <p className="text-sm font-semibold text-gray-700">Canvas is empty</p>
          <p className="text-xs text-gray-800">Right-click to add a node  ·  Use the toolbar to add items</p>
        </div>
      )}

      {/* Context menu */}
      {menu && (
        <div
          className="absolute z-50 overflow-hidden rounded-2xl border border-purple-900/40 bg-[#0d0d1a]/95 shadow-2xl backdrop-blur-sm"
          style={{ left: menu.x, top: menu.y, minWidth: 160 }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="border-b border-purple-900/30 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-600">
            Add Node
          </p>
          {Object.entries(TYPE_META).map(([type, m]) => {
            const Icon = m.icon;
            return (
              <button
                key={type}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:bg-purple-500/10 hover:text-white transition-colors"
                onClick={() => addAtMenu(type)}
              >
                <Icon className={`h-3.5 w-3.5 ${m.text}`} />
                {m.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
