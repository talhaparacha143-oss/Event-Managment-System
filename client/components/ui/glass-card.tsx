// src/components/ui/glass-card.tsx
import { PropsWithChildren, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Optional extra Tailwind classes */
  className?: string;
  /** Turn on the glow shadow (your existing `shadow-glow`) */
  glow?: boolean;
}

/**
 * A glass‑morphism card that forwards **all** native div props.
 * Use it exactly like a normal <div> – onClick, onKeyDown, etc. work out‑of‑the‑box.
 */
const GlassCard = ({
  children,
  className,
  glow = false,
  ...rest // ← captures onClick, onMouseEnter, style, etc.
}: PropsWithChildren<GlassCardProps>) => {
  return (
    <div
      className={cn(
        "glass-panel",           // your base glass styles
        glow && "shadow-glow",   // optional glow
        className                // any extra classes the consumer passes
      )}
      {...rest}                  // ← spread the native props
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
};

GlassCard.displayName = "GlassCard";

export default GlassCard;