import { memo } from "react";
import { Handle, Position } from "@xyflow/react";

/* One color per category */
const CATEGORY_STYLES: Record<string, { border: string; glow: string; badge: string; dot: string }> = {
  science:     { border: "border-cyan-400",   glow: "shadow-[0_0_18px_-4px_rgba(34,211,238,0.7)]",   badge: "bg-cyan-400/10 text-cyan-300",   dot: "bg-cyan-400"   },
  history:     { border: "border-amber-400",  glow: "shadow-[0_0_18px_-4px_rgba(251,191,36,0.7)]",   badge: "bg-amber-400/10 text-amber-300", dot: "bg-amber-400"  },
  technology:  { border: "border-blue-400",   glow: "shadow-[0_0_18px_-4px_rgba(96,165,250,0.7)]",   badge: "bg-blue-400/10 text-blue-300",   dot: "bg-blue-400"   },
  culture:     { border: "border-pink-400",   glow: "shadow-[0_0_18px_-4px_rgba(244,114,182,0.7)]",  badge: "bg-pink-400/10 text-pink-300",   dot: "bg-pink-400"   },
  philosophy:  { border: "border-violet-400", glow: "shadow-[0_0_18px_-4px_rgba(167,139,250,0.7)]",  badge: "bg-violet-400/10 text-violet-300",dot: "bg-violet-400"},
  nature:      { border: "border-emerald-400",glow: "shadow-[0_0_18px_-4px_rgba(52,211,153,0.7)]",   badge: "bg-emerald-400/10 text-emerald-300",dot:"bg-emerald-400"},
  arts:        { border: "border-orange-400", glow: "shadow-[0_0_18px_-4px_rgba(251,146,60,0.7)]",   badge: "bg-orange-400/10 text-orange-300",dot: "bg-orange-400" },
  society:     { border: "border-rose-400",   glow: "shadow-[0_0_18px_-4px_rgba(251,113,133,0.7)]",  badge: "bg-rose-400/10 text-rose-300",   dot: "bg-rose-400"   },
  mathematics: { border: "border-indigo-400", glow: "shadow-[0_0_18px_-4px_rgba(129,140,248,0.7)]",  badge: "bg-indigo-400/10 text-indigo-300",dot:"bg-indigo-400" },
  geography:   { border: "border-teal-400",   glow: "shadow-[0_0_18px_-4px_rgba(45,212,191,0.7)]",   badge: "bg-teal-400/10 text-teal-300",   dot: "bg-teal-400"   },
};
const DEFAULT_STYLE = CATEGORY_STYLES.science;

interface TopicNodeData {
  label: string;
  description?: string;
  level?: number;
  category?: string;
  expanding?: boolean;
}

export const TopicNodeComponent = memo(({ data, isConnectable }: { data: TopicNodeData; isConnectable?: boolean }) => {
  const isRoot = (data.level ?? 0) === 0;
  const style = CATEGORY_STYLES[data.category ?? ""] ?? DEFAULT_STYLE;

  return (
    <div className="relative group" style={{ width: isRoot ? 220 : 170 }}>
      <Handle
        type="target"
        position={Position.Top}
        isConnectable={isConnectable}
        style={{ opacity: 0, width: 1, height: 1 }}
      />

      {/* Main card */}
      <div
        className={[
          "rounded-2xl px-4 py-3 cursor-pointer select-none",
          "transition-all duration-200 ease-out",
          "hover:scale-[1.06] hover:brightness-110",
          "border",
          style.border,
          style.glow,
          data.expanding ? "node-expanding" : "",
          isRoot
            ? "bg-gradient-to-br from-[rgba(0,212,255,0.12)] to-[rgba(124,58,237,0.08)]"
            : "bg-[rgba(8,12,30,0.75)]",
        ].filter(Boolean).join(" ")}
      >
        {/* Category dot + label row */}
        <div className="flex items-center gap-2 mb-1">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${style.dot}`} />
          {data.category && (
            <span className={`text-[9px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded-full ${style.badge}`}>
              {data.category}
            </span>
          )}
          {data.expanding && (
            <span className="ml-auto flex gap-0.5">
              {[0,1,2].map(i => (
                <span
                  key={i}
                  className={`w-1 h-1 rounded-full ${style.dot} opacity-80`}
                  style={{ animation: `bounce 0.9s ${i*0.15}s ease-in-out infinite` }}
                />
              ))}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className={`font-semibold leading-tight ${isRoot ? "text-base text-white" : "text-sm text-white/90"}`}>
          {data.label}
        </h3>

        {/* Root sub-hint */}
        {isRoot && (
          <p className="text-[10px] text-white/40 mt-1">Click any node to expand</p>
        )}
      </div>

      {/* Hover tooltip */}
      {data.description && (
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+10px)] z-50
                     w-72 rounded-xl p-3 text-xs leading-relaxed text-white/70
                     opacity-0 group-hover:opacity-100 transition-all duration-200
                     scale-95 group-hover:scale-100
                     shadow-2xl"
          style={{
            background: "rgba(6,10,24,0.95)",
            border: "1px solid rgba(255,255,255,0.10)",
            backdropFilter: "blur(20px)",
          }}
        >
          <p className="font-medium text-white/90 mb-1">{data.label}</p>
          <p>{data.description}</p>
          {/* arrow */}
          <span
            className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0"
            style={{
              borderLeft: "6px solid transparent",
              borderRight: "6px solid transparent",
              borderTop: "6px solid rgba(255,255,255,0.10)",
            }}
          />
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        isConnectable={isConnectable}
        style={{ opacity: 0, width: 1, height: 1 }}
      />
    </div>
  );
});

TopicNodeComponent.displayName = "TopicNodeComponent";
