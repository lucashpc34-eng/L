import { InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface CyberInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const CyberInput = forwardRef<HTMLInputElement, CyberInputProps>(
  ({ className, label, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-xs font-mono text-primary/70 mb-1 uppercase tracking-wider">
            {`> ${label}`}
          </label>
        )}
        <div className="relative group">
          <input
            className={cn(
              "w-full bg-black/50 border border-primary/30 px-4 py-3 text-foreground placeholder:text-muted-foreground/50",
              "font-mono focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50",
              "transition-all duration-200",
              className
            )}
            ref={ref}
            {...props}
          />
          <div className="absolute bottom-0 right-0 w-3 h-3 border-r border-b border-primary/50 opacity-50 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>
    );
  }
);
CyberInput.displayName = "CyberInput";
