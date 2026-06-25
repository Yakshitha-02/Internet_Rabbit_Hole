import { useCallback, useState, useEffect, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  applyNodeChanges,
  applyEdgeChanges,
  NodeChange,
  EdgeChange,
  Node,
  Edge,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  MiniMap,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { TopicNodeComponent } from "./TopicNode";
import { useExpandNode, useSaveMap } from "@workspace/api-client-react";
import { Button } from "../ui/button";
import { Save, Download, Loader2, ZoomIn } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import * as htmlToImage from "html-to-image";

const nodeTypes = { topic: TopicNodeComponent };

const CATEGORY_EDGE_COLORS: Record<string, string> = {
  science:     "#22d3ee",
  history:     "#fbbf24",
  technology:  "#60a5fa",
  culture:     "#f472b6",
  philosophy:  "#a78bfa",
  nature:      "#34d399",
  arts:        "#fb923c",
  society:     "#fb7185",
  mathematics: "#818cf8",
  geography:   "#2dd4bf",
};

function edgeColor(nodes: Node[], targetId: string): string {
  const target = nodes.find((n) => n.id === targetId);
  const cat = (target?.data?.category as string) ?? "";
  return CATEGORY_EDGE_COLORS[cat] ?? "#00d4ff";
}

interface GraphCanvasProps {
  initialNodes: Node[];
  initialEdges: Edge[];
  readOnly?: boolean;
}

function GraphCanvasInner({ initialNodes, initialEdges, readOnly = false }: GraphCanvasProps) {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const [expandingId, setExpandingId] = useState<string | null>(null);
  const { fitView } = useReactFlow();
  const { toast } = useToast();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const expandNodeMutation = useExpandNode();
  const saveMapMutation = useSaveMap();

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    setTimeout(() => fitView({ padding: 0.15, duration: 600 }), 120);
  }, [initialNodes, initialEdges, fitView]);

  const onNodesChangeCb = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  const onEdgesChangeCb = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onNodeClick = useCallback(
    async (_: React.MouseEvent, node: Node) => {
      if (readOnly || expandingId) return;
      setExpandingId(node.id);
      // Mark node as expanding
      setNodes((prev) =>
        prev.map((n) =>
          n.id === node.id ? { ...n, data: { ...n.data, expanding: true } } : n
        )
      );
      try {
        const parentTopic = nodes.find((n) => n.data.level === 0)?.data.label ?? "";
        const existingNodeLabels = nodes.map((n) => n.data.label as string);

        const newGraph = await expandNodeMutation.mutateAsync({
          data: { nodeId: node.id, nodeLabel: node.data.label as string, parentTopic, existingNodeLabels },
        });

        if (newGraph?.nodes?.length) {
          // Position new nodes relative to clicked node
          const clickedPos = node.position;
          const rfNodes = newGraph.nodes.map((n) => ({
            id: n.id,
            type: "topic",
            position: { x: clickedPos.x + n.x, y: clickedPos.y + n.y },
            data: { label: n.label, description: n.description, level: n.level, category: n.category },
          }));

          const rfEdges = newGraph.edges.map((e) => {
            const color = edgeColor(rfNodes, e.target);
            return {
              id: e.id,
              source: e.source,
              target: e.target,
              animated: true,
              style: { stroke: color, strokeWidth: 1.5, opacity: 0.75 },
            };
          });

          setNodes((prev) => {
            const ids = new Set(prev.map((p) => p.id));
            const cleared = prev.map((n) =>
              n.id === node.id ? { ...n, data: { ...n.data, expanding: false } } : n
            );
            return [...cleared, ...rfNodes.filter((n) => !ids.has(n.id))];
          });
          setEdges((prev) => {
            const ids = new Set(prev.map((p) => p.id));
            return [...prev, ...rfEdges.filter((e) => !ids.has(e.id))];
          });
          setTimeout(() => fitView({ padding: 0.15, duration: 700 }), 150);
        }
      } catch {
        toast({ title: "Could not expand node", description: "Wikipedia may not have data for this topic.", variant: "destructive" });
      } finally {
        setExpandingId(null);
        setNodes((prev) =>
          prev.map((n) => ({ ...n, data: { ...n.data, expanding: false } }))
        );
      }
    },
    [nodes, readOnly, expandingId, expandNodeMutation, fitView, toast]
  );

  const handleExport = useCallback(() => {
    if (!wrapperRef.current) return;
    htmlToImage.toPng(wrapperRef.current, { backgroundColor: "#050914" }).then((url) => {
      const a = document.createElement("a");
      a.download = "knowledge-map.png";
      a.href = url;
      a.click();
    });
  }, []);

  const handleSave = useCallback(() => {
    const title = prompt("Name this map:");
    if (!title?.trim()) return;
    const rootTopic = nodes.find((n) => n.data.level === 0)?.data.label as string;
    saveMapMutation.mutate(
      { data: { title, rootTopic, graphData: { nodes, edges } as any } },
      { onSuccess: () => toast({ title: "Map saved!", description: title }) }
    );
  }, [nodes, edges, saveMapMutation, toast]);

  // Color edges based on target node category
  const styledEdges = edges.map((e) => {
    if (e.style?.stroke) return e;
    const color = edgeColor(nodes, e.target);
    return { ...e, animated: true, style: { stroke: color, strokeWidth: 1.5, opacity: 0.7 } };
  });

  return (
    <div className="w-full h-full relative" ref={wrapperRef}>
      <ReactFlow
        nodes={nodes}
        edges={styledEdges}
        onNodesChange={onNodesChangeCb}
        onEdgesChange={onEdgesChangeCb}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        nodesDraggable={!readOnly}
        nodesConnectable={false}
        style={{ background: "transparent" }}
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1.5} color="rgba(255,255,255,0.12)" />
        <Controls showInteractive={false} />
        <MiniMap
          style={{ background: "rgba(6,10,24,0.85)", border: "1px solid rgba(255,255,255,0.08)" }}
          maskColor="rgba(0,0,0,0.4)"
          nodeColor={(n) => CATEGORY_EDGE_COLORS[(n.data?.category as string) ?? ""] ?? "#00d4ff"}
          nodeStrokeWidth={0}
        />
      </ReactFlow>

      {/* Expanding overlay */}
      {expandingId && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-4 py-2 rounded-full text-sm text-white/80"
          style={{ background: "rgba(6,10,24,0.85)", border: "1px solid rgba(255,255,255,0.10)", backdropFilter: "blur(12px)" }}
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
          Finding related concepts…
        </div>
      )}

      {/* Toolbar */}
      {!readOnly && nodes.length > 0 && (
        <div className="absolute bottom-6 right-6 flex flex-col gap-2 z-10">
          <button
            title="Fit to screen"
            onClick={() => fitView({ padding: 0.15, duration: 500 })}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-110"
            style={{ background: "rgba(6,10,24,0.85)", border: "1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(12px)" }}
          >
            <ZoomIn className="w-4 h-4 text-white/60" />
          </button>
          <button
            title="Export as PNG"
            onClick={handleExport}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-110"
            style={{ background: "rgba(6,10,24,0.85)", border: "1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(12px)" }}
          >
            <Download className="w-4 h-4 text-white/60" />
          </button>
          <button
            title="Save map"
            onClick={handleSave}
            disabled={saveMapMutation.isPending}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-110 disabled:opacity-50"
            style={{ background: "rgba(0,212,255,0.15)", border: "1px solid rgba(0,212,255,0.3)", backdropFilter: "blur(12px)" }}
          >
            {saveMapMutation.isPending
              ? <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
              : <Save className="w-4 h-4 text-cyan-400" />
            }
          </button>
        </div>
      )}
    </div>
  );
}

export function GraphCanvas(props: GraphCanvasProps) {
  return (
    <ReactFlowProvider>
      <GraphCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
