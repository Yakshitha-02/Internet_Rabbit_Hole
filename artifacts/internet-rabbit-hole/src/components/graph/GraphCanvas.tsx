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
  BackgroundVariant
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { TopicNodeComponent } from "./TopicNode";
import { useExpandNode, useSaveMap, useGenerateLearningPath } from "@workspace/api-client-react";
import { Button } from "../ui/button";
import { Save, Share2, Download, BookOpen, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import * as htmlToImage from "html-to-image";

const nodeTypes = {
  topic: TopicNodeComponent
};

interface GraphCanvasProps {
  initialNodes: Node[];
  initialEdges: Edge[];
  readOnly?: boolean;
  onNodesChange?: (nodes: Node[]) => void;
  onEdgesChange?: (edges: Edge[]) => void;
}

function GraphCanvasInner({ initialNodes, initialEdges, readOnly = false }: GraphCanvasProps) {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const { fitView } = useReactFlow();
  const { toast } = useToast();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const expandNodeMutation = useExpandNode();
  const saveMapMutation = useSaveMap();
  const learningPathMutation = useGenerateLearningPath();

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    setTimeout(() => fitView({ padding: 0.2 }), 100);
  }, [initialNodes, initialEdges, fitView]);

  const onNodesChangeCb = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  
  const onEdgesChangeCb = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onNodeClick = useCallback(async (event: React.MouseEvent, node: Node) => {
    if (readOnly) return;
    
    // Animate expanding
    try {
      const parentTopic = nodes.find(n => n.data.level === 0)?.data.label || "";
      const existingNodeLabels = nodes.map(n => n.data.label as string);
      
      const newGraph = await expandNodeMutation.mutateAsync({
        data: {
          nodeId: node.id,
          nodeLabel: node.data.label as string,
          parentTopic,
          existingNodeLabels
        }
      });
      
      if (newGraph && newGraph.nodes) {
        // Map API nodes to React Flow nodes
        const rfNodes = newGraph.nodes.map(n => ({
          id: n.id,
          type: 'topic',
          position: { x: n.x, y: n.y },
          data: { label: n.label, description: n.description, level: n.level, category: n.category }
        }));
        
        const rfEdges = newGraph.edges.map(e => ({
          id: e.id,
          source: e.source,
          target: e.target,
          animated: true,
          style: { stroke: '#00d4ff', strokeWidth: 2 }
        }));
        
        // Merge without duplicates
        setNodes(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const toAdd = rfNodes.filter(n => !existingIds.has(n.id));
          return [...prev, ...toAdd];
        });
        
        setEdges(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const toAdd = rfEdges.filter(e => !existingIds.has(e.id));
          return [...prev, ...toAdd];
        });
        
        setTimeout(() => fitView({ padding: 0.2, duration: 800 }), 100);
      }
    } catch (e) {
      toast({ title: "Failed to expand node", variant: "destructive" });
    }
  }, [nodes, readOnly, expandNodeMutation, fitView, toast]);

  const handleExport = useCallback(() => {
    if (wrapperRef.current === null) return;
    htmlToImage.toPng(wrapperRef.current, { backgroundColor: '#050a1a' })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = 'knowledge-map.png';
        link.href = dataUrl;
        link.click();
      });
  }, []);

  const handleSave = useCallback(() => {
    const title = prompt("Enter a title for this map:");
    if (!title) return;
    
    const rootTopic = nodes.find(n => n.data.level === 0)?.data.label as string;
    
    saveMapMutation.mutate({
      data: {
        title,
        rootTopic,
        graphData: { nodes, edges } as any
      }
    }, {
      onSuccess: () => {
        toast({ title: "Map saved successfully!" });
      }
    });
  }, [nodes, edges, saveMapMutation, toast]);

  return (
    <div className="w-full h-full relative" ref={wrapperRef}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChangeCb}
        onEdgesChange={onEdgesChangeCb}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        nodesDraggable={!readOnly}
        nodesConnectable={false}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={2} color="#ffffff20" />
        <Controls className="bg-background/80 glass border-white/10 fill-white" />
      </ReactFlow>
      
      {/* Toolbar */}
      {!readOnly && (
        <div className="absolute bottom-6 right-6 flex gap-2 z-10">
          <Button variant="outline" size="icon" className="glass hover:bg-white/10 rounded-full" onClick={handleExport}>
            <Download className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" className="glass hover:bg-white/10 rounded-full" onClick={handleSave} disabled={saveMapMutation.isPending || nodes.length === 0}>
            {saveMapMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          </Button>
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
