import { useParams, Link } from "wouter";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Node, Edge } from "@xyflow/react";
import { useGetSharedMap } from "@workspace/api-client-react";

export default function SharedMap() {
  const params = useParams();
  const token = params.token ?? "";

  const { data: map, isLoading, error } = useGetSharedMap(token, {
    query: { enabled: !!token }
  });

  if (isLoading) {
    return (
      <div className="w-full h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !map) {
    return (
      <div className="w-full h-screen bg-background flex flex-col items-center justify-center gap-4">
        <h2 className="text-xl font-semibold text-destructive">Shared map not found</h2>
        <Button asChild variant="outline">
          <Link href="/">Explore on your own</Link>
        </Button>
      </div>
    );
  }

  const graphData = map.graphData as { nodes?: Node[]; edges?: Edge[] } | null;
  const nodes: Node[] = graphData?.nodes ?? [];
  const edges: Edge[] = graphData?.edges ?? [];

  return (
    <div className="w-full h-screen bg-background relative overflow-hidden text-foreground">
      <div className="absolute top-6 left-6 z-20 flex items-center gap-4">
        <div className="glass px-4 py-2 rounded-full font-semibold flex items-center gap-2 border border-white/10">
          {map.title}
        </div>
      </div>
      <div className="absolute top-6 right-6 z-20">
        <Button asChild className="glass" variant="outline">
          <Link href="/">Build your own</Link>
        </Button>
      </div>
      <div className="w-full h-full relative">
        <GraphCanvas initialNodes={nodes} initialEdges={edges} readOnly={true} />
      </div>
    </div>
  );
}
