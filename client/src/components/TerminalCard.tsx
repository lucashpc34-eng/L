import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TerminalCardProps {
  title: string;
  children: ReactNode;
  className?: string;
  status?: "active" | "idle" | "error" | "success";
}

export function TerminalCard({ title, children, className, status = "idle" }: TerminalCardProps) {
  const statusColor = {
    active: "bg-primary animate-pulse",
    idle: "bg-muted-foreground",
    error: "bg-destructive",
    success: "bg-green-500",
  }[status];

  return (
    <div className={cn("terminal-box flex flex-col overflow-hidden group", className)}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-primary/20 bg-primary/5">
        <h3 className="text-sm font-mono tracking-widest text-primary font-bold uppercase">
          {title}
        </h3>
        <div className="flex gap-2">
          <div className={cn("w-2 h-2 rounded-full", statusColor)} />
        </div>
      </div>
      <div className="p-4 relative z-0 flex-1 flex flex-col min-h-0">
        {/* CRT Scanline Effect Overlay for content */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-primary/5 pointer-events-none z-10 opacity-20" />
        {children}
      </div>
      
      {/* Corner decorations */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-primary" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-primary" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-primary" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-primary" />
    </div>
  );
}
