import { useState } from "react";
import { Layout } from "@/components/layout";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Sparkles, Loader2 } from "lucide-react";
import { useExploreTopic, useGetRandomTopic } from "@workspace/api-client-react";
import { Node, Edge } from "@xyflow/react";

export default function Explorer() {
  const [topic, setTopic] = useState("");
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  
  const exploreMutation = useExploreTopic();
  const randomTopicQuery = useGetRandomTopic({ query: { enabled: false } });

  const handleExplore = async (topicToExplore: string) => {
    if (!topicToExplore.trim()) return;
    
    setTopic(topicToExplore);
    const res = await exploreMutation.mutateAsync({ data: { topic: topicToExplore } });
    
    if (res && res.nodes) {
      const rfNodes = res.nodes.map(n => ({
        id: n.id,
        type: 'topic',
        position: { x: n.x, y: n.y },
        data: { label: n.label, description: n.description, level: n.level, category: n.category }
      }));
      const rfEdges = res.edges.map(e => ({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: true,
        style: { stroke: '#00d4ff', strokeWidth: 2 }
      }));
      
      setNodes(rfNodes);
      setEdges(rfEdges);
    }
  };

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleExplore(topic);
  };

  const handleSurpriseMe = async () => {
    const res = await randomTopicQuery.refetch();
    if (res.data) {
      handleExplore(res.data.topic);
    }
  };

  return (
    <Layout>
      {/* Floating Search Bar */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 w-full max-w-2xl px-4">
        <form onSubmit={onSearchSubmit} className="glass p-2 rounded-full flex items-center gap-2 shadow-2xl">
          <div className="pl-4">
            <Search className="w-5 h-5 text-muted-foreground" />
          </div>
          <Input 
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 text-lg placeholder:text-muted-foreground/50 h-12"
            placeholder="What do you want to learn about?"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
          <Button 
            type="button" 
            variant="ghost" 
            className="rounded-full hover:bg-white/5 text-primary"
            onClick={handleSurpriseMe}
            disabled={randomTopicQuery.isFetching}
          >
            {randomTopicQuery.isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            <span className="hidden sm:inline">Surprise Me</span>
          </Button>
          <Button 
            type="submit" 
            className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-6"
            disabled={exploreMutation.isPending || !topic.trim()}
          >
            {exploreMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Explore'}
          </Button>
        </form>
      </div>

      {/* Graph Area */}
      <div className="w-full h-full relative">
        {nodes.length > 0 ? (
          <GraphCanvas initialNodes={nodes} initialEdges={edges} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/50">
            <div className="text-center space-y-4">
              <Telescope className="w-16 h-16 mx-auto opacity-20" />
              <p className="text-xl tracking-wide font-light">The rabbit hole awaits.</p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

// Temporary icon component for empty state
function Telescope(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44"/><path d="m13.56 11.747 4.332-.924"/><path d="m16 21-3.105-6.21"/><path d="M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z"/><path d="m6.158 8.633 1.114 4.456"/><path d="m8 21 3.105-6.21"/><circle cx="12" cy="13" r="2"/></svg>
  );
}
