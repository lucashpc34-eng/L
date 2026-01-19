import { cn } from "@/lib/utils";

interface GlitchHeaderProps {
  text: string;
  className?: string;
  subtext?: string;
}

export function GlitchHeader({ text, className, subtext }: GlitchHeaderProps) {
  return (
    <div className={cn("mb-8", className)}>
      <h1 
        className="text-4xl md:text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-primary via-foreground to-secondary glitch-text mb-2"
        data-text={text}
      >
        {text}
      </h1>
      {subtext && (
        <p className="text-muted-foreground font-mono text-sm md:text-base border-l-2 border-primary pl-4 tracking-wider uppercase">
          {subtext}
        </p>
      )}
    </div>
  );
}
