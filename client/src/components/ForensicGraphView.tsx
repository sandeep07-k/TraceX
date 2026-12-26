import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { ForensicGraph, GraphNode } from '../types/tracex';
import { GRAPH_NODE_COLORS, formatLabel } from '../lib/format';
import { CopyButton } from './Badges';

interface Point {
  x: number;
  y: number;
}

const WIDTH = 1160;
const HEIGHT = 580;

function computeInitialPositions(graph: ForensicGraph): Record<string, Point> {
  const positions: Record<string, Point> = {};
  const byType: Record<string, GraphNode[]> = {};

  for (const node of graph.nodes) {
    if (!byType[node.type]) byType[node.type] = [];
    byType[node.type].push(node);
  }

  const placeColumn = (nodes: GraphNode[], x: number, yPad = 76) => {
    if (nodes.length === 0) return;
    const usable = HEIGHT - yPad * 2;
    if (nodes.length === 1) {
      positions[nodes[0].id] = { x, y: HEIGHT / 2 };
      return;
    }
    nodes.forEach((node, idx) => {
      const y = yPad + (usable * idx) / (nodes.length - 1);
      positions[node.id] = { x, y };
    });
  };

  placeColumn(byType.URL || [], 120, 100);
  placeColumn(byType.DOMAIN || [], 315, 100);
  placeColumn(byType.EMAIL || [], 510, 100);
  placeColumn(byType.MAIL_SERVER || [], 700, 95);
  placeColumn(byType.IP || [], 890, 105);
  placeColumn(byType.INTELLIGENCE || [], 1055, 76);

  // Place any unexpected node types in a bottom row
  const known = new Set(['URL', 'DOMAIN', 'EMAIL', 'MAIL_SERVER', 'IP', 'INTELLIGENCE']);
  const others = graph.nodes.filter((n) => !known.has(n.type));
  others.forEach((node, i) => {
    positions[node.id] = {
      x: 180 + i * 140,
      y: HEIGHT - 50,
    };
  });

  return positions;
}

function truncate(text: string, max = 22): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export function ForensicGraphView({ graph }: { graph: ForensicGraph }) {
  const initialPositions = useMemo(() => computeInitialPositions(graph), [graph]);
  const [positions, setPositions] = useState<Record<string, Point>>(initialPositions);
  const [selectedId, setSelectedId] = useState<string | null>(graph.nodes[0]?.id ?? null);
  const [zoom, setZoom] = useState(1);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    setPositions(computeInitialPositions(graph));
    setSelectedId(graph.nodes[0]?.id ?? null);
    setZoom(1);
  }, [graph]);

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedId) ?? null,
    [graph.nodes, selectedId]
  );

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return graph.edges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id);
  }, [graph.edges, selectedNode]);

  const nodeMap = useMemo(() => {
    const map: Record<string, GraphNode> = {};
    for (const node of graph.nodes) map[node.id] = node;
    return map;
  }, [graph.nodes]);

  const presentTypes = useMemo(() => Array.from(new Set(graph.nodes.map((n) => n.type))), [graph.nodes]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const viewW = WIDTH / zoom;
    const viewH = HEIGHT / zoom;
    const offsetX = (WIDTH - viewW) / 2;
    const offsetY = (HEIGHT - viewH) / 2;
    const x = offsetX + ((e.clientX - rect.left) / rect.width) * viewW;
    const y = offsetY + ((e.clientY - rect.top) / rect.height) * viewH;
    setPositions((prev) => ({
      ...prev,
      [draggingId]: {
        x: Math.max(40, Math.min(WIDTH - 40, x)),
        y: Math.max(36, Math.min(HEIGHT - 36, y)),
      },
    }));
  };

  if (graph.nodes.length === 0) {
    return (
      <div className="surface-card rounded-xl p-12 text-center">
        <p className="text-sm text-slate-400">No forensic graph entities were generated for this case.</p>
      </div>
    );
  }

  const viewW = WIDTH / zoom;
  const viewH = HEIGHT / zoom;
  const viewBox = `${(WIDTH - viewW) / 2} ${(HEIGHT - viewH) / 2} ${viewW} ${viewH}`;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
      <div className="surface-card overflow-hidden rounded-xl">
        {/* Graph toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {presentTypes.map((type) => {
              const style = GRAPH_NODE_COLORS[type] ?? {
                fill: '#1e293b',
                stroke: '#94a3b8',
                badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
              };
              return (
                <span
                  key={type}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${style.badge}`}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: style.stroke }} />
                  {formatLabel(type)}
                </span>
              );
            })}
          </div>
          <div className="flex items-center gap-1">
            <span className="mr-2 font-mono text-[11px] text-slate-500">
              {graph.node_count} nodes · {graph.edge_count} edges
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              className="rounded-md border border-slate-800 bg-slate-900/70 p-1.5 text-slate-300 transition hover:border-slate-700 hover:text-white"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
              className="rounded-md border border-slate-800 bg-slate-900/70 p-1.5 text-slate-300 transition hover:border-slate-700 hover:text-white"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPositions(computeInitialPositions(graph));
                setZoom(1);
              }}
              className="rounded-md border border-slate-800 bg-slate-900/70 p-1.5 text-slate-300 transition hover:border-slate-700 hover:text-white"
              title="Reset layout"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive SVG Canvas */}
        <div className="relative bg-[#070b14]">
          <svg
            ref={svgRef}
            viewBox={viewBox}
            className="h-[520px] w-full cursor-grab select-none active:cursor-grabbing"
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
          >
            <defs>
              <marker
                id="arrow"
                viewBox="0 0 10 10"
                refX="27"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="rgba(148,163,184,0.55)" />
              </marker>
              <marker
                id="arrow-active"
                viewBox="0 0 10 10"
                refX="27"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#22d3ee" />
              </marker>
            </defs>

            {/* Edges */}
            {graph.edges.map((edge) => {
              const p1 = positions[edge.source];
              const p2 = positions[edge.target];
              if (!p1 || !p2) return null;
              const isHighlighted =
                selectedId != null && (edge.source === selectedId || edge.target === selectedId);
              const sameColumn = Math.abs(p1.x - p2.x) < 12;
              const isSkipEdge = sameColumn && Math.abs(p1.y - p2.y) > 220;
              const curveOffset = isSkipEdge ? 82 : sameColumn ? 42 : 0;
              const cx = (p1.x + p2.x) / 2 - curveOffset;
              const cy = (p1.y + p2.y) / 2;
              const mx = sameColumn ? (p1.x + 2 * cx + p2.x) / 4 : (p1.x + p2.x) / 2;
              const my = sameColumn ? (p1.y + 2 * cy + p2.y) / 4 : (p1.y + p2.y) / 2;

              return (
                <g key={edge.id}>
                  {sameColumn ? (
                    <path
                      d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                      fill="none"
                      stroke={isHighlighted ? '#22d3ee' : 'rgba(148,163,184,0.28)'}
                      strokeWidth={isHighlighted ? 2 : 1.25}
                      markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow)'}
                    />
                  ) : (
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={isHighlighted ? '#22d3ee' : 'rgba(148,163,184,0.28)'}
                      strokeWidth={isHighlighted ? 2 : 1.25}
                      markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow)'}
                    />
                  )}
                  <rect
                    x={mx - 44}
                    y={my - 8}
                    width="88"
                    height="15"
                    rx="4"
                    fill="#070b14"
                    fillOpacity="0.92"
                  />
                  <text
                    x={mx}
                    y={my + 3}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[8px] uppercase tracking-wider"
                    fill={isHighlighted ? '#67e8f9' : '#64748b'}
                  >
                    {edge.relation.replace(/_/g, ' ')}
                  </text>
                </g>
              );
            })}

            {/* Nodes */}
            {graph.nodes.map((node) => {
              const pos = positions[node.id];
              if (!pos) return null;
              const color = GRAPH_NODE_COLORS[node.type] ?? { fill: '#1e293b', stroke: '#94a3b8' };
              const isSelected = node.id === selectedId;
              const isConnected =
                selectedId != null &&
                graph.edges.some(
                  (e) =>
                    (e.source === selectedId && e.target === node.id) ||
                    (e.target === selectedId && e.source === node.id)
                );
              const dimmed = selectedId != null && !isSelected && !isConnected;
              const r = node.type === 'EMAIL' ? 24 : 18;

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  opacity={dimmed ? 0.35 : 1}
                  className="cursor-pointer transition-opacity"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedId(node.id);
                    setDraggingId(node.id);
                  }}
                >
                  {isSelected && (
                    <circle
                      r={r + 6}
                      fill="none"
                      stroke={color.stroke}
                      strokeOpacity="0.45"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle
                    r={r}
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth={isSelected ? 2.5 : 1.75}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={color.stroke}
                    className="pointer-events-none font-mono text-[9px] font-bold"
                  >
                    {node.type.slice(0, 3)}
                  </text>
                  <text
                    y={r + 14}
                    textAnchor="middle"
                    fill={isSelected ? '#f8fafc' : '#cbd5e1'}
                    className="pointer-events-none font-mono text-[10px]"
                  >
                    {truncate(node.label, 28)}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md border border-slate-800/80 bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] text-slate-400">
            <Maximize2 className="h-3 w-3" />
            Drag nodes to rearrange · Click node to inspect
          </div>
        </div>
      </div>

      {/* Node Inspector */}
      <aside className="surface-card flex flex-col rounded-xl p-4">
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Entity Inspector
        </h3>
        {selectedNode ? (
          <div className="mt-4 space-y-4">
            <div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  (GRAPH_NODE_COLORS[selectedNode.type] ?? { badge: 'bg-slate-800 text-slate-300 border-slate-700' }).badge
                }`}
              >
                {selectedNode.type}
              </span>
              <div className="mt-2 flex items-start justify-between gap-2">
                <p className="break-all font-mono text-sm font-medium text-slate-100">
                  {selectedNode.label}
                </p>
                <CopyButton value={selectedNode.value || selectedNode.label} />
              </div>
              {selectedNode.value && selectedNode.value !== selectedNode.label && (
                <p className="mt-1 break-all font-mono text-xs text-slate-500">
                  {selectedNode.value}
                </p>
              )}
            </div>

            <div className="border-t border-slate-800/80 pt-3">
              <h4 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Metadata
              </h4>
              {Object.keys(selectedNode.metadata || {}).length > 0 ? (
                <dl className="space-y-1.5">
                  {Object.entries(selectedNode.metadata).map(([k, v]) => (
                    <div key={k} className="rounded-md bg-slate-900/70 px-2.5 py-1.5">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        {formatLabel(k)}
                      </dt>
                      <dd className="mt-0.5 break-all font-mono text-xs text-slate-200">
                        {typeof v === 'object' ? JSON.stringify(v) : String(v ?? 'N/A')}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-xs text-slate-500">No additional metadata attached.</p>
              )}
            </div>

            <div className="border-t border-slate-800/80 pt-3">
              <h4 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Relationships ({connectedEdges.length})
              </h4>
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {connectedEdges.map((edge) => {
                  const outgoing = edge.source === selectedNode.id;
                  const peer = nodeMap[outgoing ? edge.target : edge.source];
                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => peer && setSelectedId(peer.id)}
                      className="w-full rounded-md border border-slate-800/80 bg-slate-900/60 px-2.5 py-2 text-left transition hover:border-cyan-500/40"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-cyan-400">
                        <span>{outgoing ? '→ OUT' : '← IN'}</span>
                        <span>{edge.relation}</span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-xs text-slate-200">
                        {peer?.label || (outgoing ? edge.target : edge.source)}
                      </p>
                    </button>
                  );
                })}
                {connectedEdges.length === 0 && (
                  <p className="text-xs text-slate-500">Isolated entity.</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-500">Select a node on the canvas to inspect its details.</p>
        )}
      </aside>
    </div>
  );
}
