import React, { useMemo, useState } from "react";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  IconButton,
  PageHeader,
  Select,
} from "../../components";
import { useMockData } from "../../test/mockStore";

const NODE_COLORS: Record<string, string> = {
  asset: "#4263EB",
  finding: "#E9943A",
  privileged_system: "#64748B",
  credential: "#D6A83E",
  crown_jewel: "#DC5555",
};

export const AttackGraphPage: React.FC = () => {
  const { graphNodes, graphEdges } = useMockData();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [nodeTypeFilter, setNodeTypeFilter] = useState("ALL");
  const [crownPathOnly, setCrownPathOnly] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(graphNodes[0]?.id ?? null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const visibleNodes = useMemo(
    () =>
      graphNodes.filter(
        (n) => nodeTypeFilter === "ALL" || n.node_type === nodeTypeFilter,
      ),
    [graphNodes, nodeTypeFilter],
  );

  const visibleNodeSet = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const visibleEdges = useMemo(
    () =>
      graphEdges.filter((e) => {
        if (!visibleNodeSet.has(e.source) || !visibleNodeSet.has(e.target)) return false;
        if (crownPathOnly && !e.on_crown_jewel_path) return false;
        return true;
      }),
    [crownPathOnly, graphEdges, visibleNodeSet],
  );

  const nodeMap = useMemo(() => new Map(graphNodes.map((n) => [n.id, n])), [graphNodes]);
  const selectedNode = graphNodes.find((n) => n.id === selectedNodeId) ?? null;
  const selectedEdge = graphEdges.find((e) => e.id === selectedEdgeId) ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attack Graph & Escalation Paths"
        subtitle="Representative NetworkX topology showing stepping-stone paths to crown jewels"
        actions={
          <div className="flex items-center gap-1.5">
            <IconButton label="Zoom out" variant="secondary" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}>
              <ZoomOut className="h-4 w-4" />
            </IconButton>
            <IconButton label="Zoom in" variant="secondary" onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.2).toFixed(1)))}>
              <ZoomIn className="h-4 w-4" />
            </IconButton>
            <IconButton
              label="Fit to view"
              variant="secondary"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            >
              <Maximize2 className="h-4 w-4" />
            </IconButton>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface px-4 py-3 text-xs">
        <Select
          id="graph-node-filter"
          aria-label="Filter node type"
          value={nodeTypeFilter}
          onChange={(e) => setNodeTypeFilter(e.target.value)}
          options={[
            { value: "ALL", label: "All Node Types" },
            { value: "asset", label: "Assets" },
            { value: "finding", label: "Findings" },
            { value: "privileged_system", label: "Privileged Systems" },
            { value: "credential", label: "Credentials" },
            { value: "crown_jewel", label: "Crown Jewels" },
          ]}
        />
        <label className="flex items-center gap-2 font-medium text-ink">
          <input
            type="checkbox"
            checked={crownPathOnly}
            onChange={(e) => setCrownPathOnly(e.target.checked)}
          />
          Highlight Crown-Jewel Paths Only
        </label>
        <div className="ml-auto flex flex-wrap items-center gap-3 text-[11px] text-muted">
          <span>Solid = Confirmed edge</span>
          <span>Dashed = Inferred edge</span>
          <span className="font-mono">Zoom: {Math.round(zoom * 100)}%</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-3">
            {visibleNodes.length === 0 ? (
              <EmptyState title="No graph nodes match filter" description="Select 'All Node Types' to restore the graph." />
            ) : (
              <svg
                viewBox="0 0 800 340"
                className="h-80 w-full rounded-lg border border-line bg-canvas"
                role="img"
                aria-label="Interactive attack graph"
              >
                <defs>
                  <marker id="vp-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#64748B" />
                  </marker>
                </defs>
                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {visibleEdges.map((edge) => {
                    const src = nodeMap.get(edge.source);
                    const dst = nodeMap.get(edge.target);
                    if (!src || !dst) return null;
                    const midX = (src.x + dst.x) / 2;
                    const midY = (src.y + dst.y) / 2 - 8;
                    const active = selectedEdgeId === edge.id;
                    return (
                      <g
                        key={edge.id}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedEdgeId(edge.id);
                          setSelectedNodeId(null);
                        }}
                      >
                        <line
                          x1={src.x + 55}
                          y1={src.y}
                          x2={dst.x - 55}
                          y2={dst.y}
                          stroke={active ? "#4263EB" : edge.on_crown_jewel_path ? "#DC5555" : "#94A3B8"}
                          strokeWidth={active ? 3 : 2}
                          strokeDasharray={edge.is_inferred ? "5 4" : undefined}
                          markerEnd="url(#vp-arrow)"
                        />
                        <text x={midX} y={midY} textAnchor="middle" className="fill-slate-500 text-[9px] font-medium">
                          {edge.relationship_type}
                        </text>
                      </g>
                    );
                  })}

                  {visibleNodes.map((node) => {
                    const active = selectedNodeId === node.id;
                    const color = NODE_COLORS[node.node_type] ?? "#4263EB";
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x - 55}, ${node.y - 22})`}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedNodeId(node.id);
                          setSelectedEdgeId(null);
                        }}
                      >
                        <rect
                          width={110}
                          height={44}
                          rx={8}
                          fill="#FFFFFF"
                          stroke={active ? "#20242C" : color}
                          strokeWidth={active ? 2.5 : 1.75}
                        />
                        <text x={55} y={18} textAnchor="middle" className="fill-slate-900 text-[10px] font-semibold">
                          {node.label}
                        </text>
                        <text x={55} y={33} textAnchor="middle" className="fill-slate-500 text-[9px]">
                          {node.node_type.replace("_", " ")}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            )}
            <div className="mt-2 flex items-center justify-between text-xs text-muted">
              <div className="flex gap-2">
                <button type="button" className="underline" onClick={() => setPan((p) => ({ ...p, x: p.x - 30 }))}>
                  Pan Left
                </button>
                <button type="button" className="underline" onClick={() => setPan((p) => ({ ...p, x: p.x + 30 }))}>
                  Pan Right
                </button>
              </div>
              <span>Click any node or edge to inspect evidence</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Inspector & Legend" subtitle="Selected graph entity" />
          <CardContent className="space-y-4 text-xs">
            {selectedNode ? (
              <div className="space-y-2 rounded-lg bg-canvas p-3">
                <p className="font-semibold text-sm text-ink">{selectedNode.label}</p>
                <Badge tone={selectedNode.is_crown_jewel ? "critical" : "accent"}>
                  {selectedNode.node_type.replace("_", " ")}
                </Badge>
                <p className="text-muted">Entity Ref: {selectedNode.entity_id}</p>
                <p className="text-muted">
                  Crown Jewel: {selectedNode.is_crown_jewel ? "Yes" : "No"}
                </p>
              </div>
            ) : selectedEdge ? (
              <div className="space-y-2 rounded-lg bg-canvas p-3">
                <p className="font-semibold text-sm text-ink">{selectedEdge.relationship_type}</p>
                <Badge tone={selectedEdge.is_inferred ? "medium" : "low"}>
                  {selectedEdge.is_inferred ? "Inferred Relationship" : "Confirmed Relationship"}
                </Badge>
                <p className="text-muted">
                  {selectedEdge.source} → {selectedEdge.target}
                </p>
              </div>
            ) : (
              <p className="text-muted">Select a node or edge in the canvas.</p>
            )}

            <div className="space-y-1.5 border-t border-line pt-3">
              <p className="font-semibold text-ink">Node Legend</p>
              {Object.entries(NODE_COLORS).map(([kind, color]) => (
                <div key={kind} className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
                  <span className="capitalize text-muted">{kind.replace("_", " ")}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
