import { useParams, Link } from "wouter";
import { Layout } from "@/components/layout";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { useGetMap } from "@workspace/api-client-react";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Node, Edge } from "@xyflow/react";

export default function SavedMap() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  
  const { data: map, isLoading, error } = useGetMap(id, {
    query: { enabled: !!id, queryKey: ['map', id] }
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="w-full h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (error || !map) {
    return (
      <Layout>
        <div className="w-full h-full flex flex-col items-center justify-center">
          <h2 className="text-xl font-semibold text-destructive mb-4">Map not found</h2>
          <Button asChild variant="outline">
            <Link href="/maps">Back to Library</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const graphData = map.graphData as any;
  const nodes: Node[] = graphData?.nodes || [];
  const edges: Edge[] = graphData?.edges || [];

  return (
    <Layout>
      <div className="absolute top-6 left-6 z-20 flex items-center gap-4">
        <Button asChild variant="ghost" size="icon" className="glass rounded-full">
          <Link href="/maps"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <div className="glass px-4 py-2 rounded-full font-semibold">
          {map.title}
        </div>
      </div>
      
      <div className="w-full h-full relative">
        <GraphCanvas initialNodes={nodes} initialEdges={edges} readOnly={true} />
      </div>
    </Layout>
  );
}
