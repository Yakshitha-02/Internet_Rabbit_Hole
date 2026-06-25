import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import { Sparkles } from "lucide-react";

export const TopicNodeComponent = memo(({ data, isConnectable }: any) => {
  const level = data.level || 0;
  const isRoot = level === 0;
  
  const width = isRoot ? 240 : 180;
  const colorClass = isRoot ? "border-primary glow-cyan" : "border-secondary glow-violet";
  
  return (
    <div 
      className={`glass rounded-xl p-4 cursor-pointer transition-all duration-300 hover:scale-105 group flex flex-col items-center justify-center text-center ${colorClass}`}
      style={{ width, minHeight: isRoot ? 100 : 80 }}
    >
      <Handle type="target" position={Position.Top} isConnectable={isConnectable} className="opacity-0" />
      
      {isRoot && <Sparkles className="w-5 h-5 text-primary mb-2" />}
      <h3 className={`font-semibold ${isRoot ? 'text-lg' : 'text-sm'} text-foreground group-hover:text-primary transition-colors`}>
        {data.label}
      </h3>
      
      {data.description && (
        <div className="absolute top-full mt-2 w-64 bg-background/95 backdrop-blur-xl border border-white/10 rounded-lg p-3 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
          {data.description}
        </div>
      )}
      
      <Handle type="source" position={Position.Bottom} isConnectable={isConnectable} className="opacity-0" />
    </div>
  );
});
