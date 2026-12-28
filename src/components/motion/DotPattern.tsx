import React from "react";
import { cn } from "@/lib/utils";

/**
 * Magic UI-inspired architectural dot grid with soft radial fade.
 */
export function DotPattern({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
      style={{
        backgroundImage:
          "radial-gradient(circle, currentColor 1px, transparent 1px)",
        backgroundSize: "22px 22px",
        maskImage:
          "radial-gradient(ellipse 75% 65% at 50% 35%, #000 35%, transparent 100%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 75% 65% at 50% 35%, #000 35%, transparent 100%)",
      }}
    />
  );
}
