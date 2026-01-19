import { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface CyberButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "destructive";
  isLoading?: boolean;
}

export function CyberButton({ 
  children, 
  className, 
  variant = "primary", 
  isLoading,
  disabled,
  ...props 
}: CyberButtonProps) {
  
  const variants = {
    primary: "border-primary text-primary hover:bg-primary/10 shadow-[0_0_10px_rgba(0,255,255,0.2)] hover:shadow-[0_0_20px_rgba(0,255,255,0.4)]",
    secondary: "border-secondary text-secondary hover:bg-secondary/10 shadow-[0_0_10px_rgba(147,51,234,0.2)] hover:shadow-[0_0_20px_rgba(147,51,234,0.4)]",
    destructive: "border-destructive text-destructive hover:bg-destructive/10 shadow-[0_0_10px_rgba(239,68,68,0.2)] hover:shadow-[0_0_20px_rgba(239,68,68,0.4)]",
  };

  return (
    <button
      className={cn(
        "relative px-6 py-3 font-mono font-bold uppercase tracking-widest transition-all duration-200",
        "border-2 bg-black/50 backdrop-blur-sm",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none",
        "active:translate-y-0.5",
        variants[variant],
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      <div className="flex items-center justify-center gap-2">
        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
        {children}
      </div>
      
      {/* Decorative cuts */}
      <div className="absolute -top-1 -right-1 w-2 h-2 bg-background border-b border-l border-current transform rotate-45" />
      <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-background border-t border-r border-current transform rotate-45" />
    </button>
  );
}
