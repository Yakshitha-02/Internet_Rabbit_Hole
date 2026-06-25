import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { Input } from "@/components/ui/input";
import { Search, Sparkles, Loader2 } from "lucide-react";
import { useExploreTopic, useGetRandomTopic } from "@workspace/api-client-react";
import { Node, Edge } from "@xyflow/react";

const SUGGESTED = [
  "Quantum mechanics", "Roman Empire", "DNA", "Black holes",
  "Renaissance", "Artificial intelligence", "Volcanoes", "The Internet",
];

export default function Explorer() {
  const [topic, setTopic] = useState("");
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [activeTopic, setActiveTopic] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const exploreMutation = useExploreTopic();
  const randomTopicQuery = useGetRandomTopic({ query: { enabled: false } });

  const handleExplore = async (topicToExplore: string) => {
    const t = topicToExplore.trim();
    if (!t) return;
    setTopic(t);
    setActiveTopic("");
    const res = await exploreMutation.mutateAsync({ data: { topic: t } });
    if (res?.nodes) {
      const rfNodes = res.nodes.map((n) => ({
        id: n.id,
        type: "topic",
        position: { x: n.x, y: n.y },
        data: { label: n.label, description: n.description, level: n.level, category: n.category },
      }));
      const rfEdges = res.edges.map((e) => ({
        id: e.id, source: e.source, target: e.target,
        animated: true, style: { stroke: "#00d4ff", strokeWidth: 1.5, opacity: 0.7 },
      }));
      setNodes(rfNodes);
      setEdges(rfEdges);
      setActiveTopic(res.nodes[0]?.label ?? t);
    }
  };

  const handleSurpriseMe = async () => {
    const res = await randomTopicQuery.refetch();
    if (res.data) {
      setTopic(res.data.topic);
      handleExplore(res.data.topic);
    }
  };

  const isLoading = exploreMutation.isPending || randomTopicQuery.isFetching;

  return (
    <Layout>
      {/* ── Ambient background ── */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="orb orb-cyan" />
        <div className="orb orb-violet" />
        <div className="orb orb-pink" />
        <div className="starfield" />
      </div>

      {/* ── Search bar ── */}
      <div className="absolute top-5 left-1/2 -translate-x-1/2 z-30 w-full max-w-xl px-4">
        <form
          onSubmit={(e) => { e.preventDefault(); handleExplore(topic); }}
          className="relative flex items-center rounded-2xl overflow-hidden shadow-2xl"
          style={{
            background: "rgba(6,10,24,0.80)",
            border: "1px solid rgba(255,255,255,0.10)",
            backdropFilter: "blur(20px)",
          }}
        >
          <div className="pl-4 flex-shrink-0">
            {isLoading
              ? <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
              : <Search className="w-4 h-4 text-white/30" />
            }
          </div>

          <Input
            ref={inputRef}
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 text-sm placeholder:text-white/25 h-11 px-3 text-white"
            placeholder="Explore any topic…"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={isLoading}
          />

          <div className="flex items-center gap-1 pr-2">
            <button
              type="button"
              onClick={handleSurpriseMe}
              disabled={isLoading}
              className="h-7 px-2.5 rounded-lg text-xs font-medium text-violet-300 hover:text-violet-200 hover:bg-violet-500/10 transition-colors disabled:opacity-40 flex items-center gap-1.5"
            >
              <Sparkles className="w-3 h-3" />
              <span className="hidden sm:inline">Surprise</span>
            </button>
            <button
              type="submit"
              disabled={isLoading || !topic.trim()}
              className="h-7 px-3 rounded-lg text-xs font-semibold bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/30 transition-all disabled:opacity-40"
            >
              Explore
            </button>
          </div>
        </form>

        {/* Active topic pill */}
        {activeTopic && (
          <div className="mt-2 flex justify-center">
            <span className="text-[11px] text-white/40 px-3 py-1 rounded-full"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
              Exploring: <span className="text-cyan-400">{activeTopic}</span>
              {" "}— click any node to expand
            </span>
          </div>
        )}
      </div>

      {/* ── Graph or empty state ── */}
      <div className="w-full h-full relative z-10">
        {nodes.length > 0 ? (
          <GraphCanvas initialNodes={nodes} initialEdges={edges} />
        ) : (
          <EmptyState loading={isLoading} onSuggest={(s) => { setTopic(s); handleExplore(s); }} />
        )}
      </div>
    </Layout>
  );
}

function EmptyState({ loading, onSuggest }: { loading: boolean; onSuggest: (s: string) => void }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-8 pt-16">
      {loading ? (
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20 animate-ping" />
            <div className="absolute inset-2 rounded-full border-2 border-violet-500/30 animate-ping" style={{ animationDelay: "0.3s" }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
            </div>
          </div>
          <p className="text-sm text-white/40 tracking-wide">Building your knowledge graph…</p>
        </div>
      ) : (
        <>
          {/* Central glow */}
          <div className="relative flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: "radial-gradient(circle, rgba(0,212,255,0.15) 0%, transparent 70%)", border: "1px solid rgba(0,212,255,0.2)" }}>
              <Search className="w-8 h-8 text-cyan-400/60" />
            </div>
            <p className="text-xl font-light text-white/30 tracking-wide">The rabbit hole awaits</p>
            <p className="text-xs text-white/20">Type anything above, or try one of these:</p>
          </div>

          {/* Suggestion chips */}
          <div className="flex flex-wrap justify-center gap-2 max-w-lg px-8">
            {SUGGESTED.map((s) => (
              <button
                key={s}
                onClick={() => onSuggest(s)}
                className="text-xs px-3 py-1.5 rounded-full transition-all hover:scale-105"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.09)",
                  color: "rgba(255,255,255,0.5)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "rgba(0,212,255,0.08)";
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(0,212,255,0.25)";
                  (e.currentTarget as HTMLElement).style.color = "rgba(0,212,255,0.9)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.04)";
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.09)";
                  (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.5)";
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
