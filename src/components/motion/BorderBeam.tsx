"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Magic UI-inspired animated border beam that smoothly orbits a card's perimeter.
 */
export function BorderBeam({
  className,
  duration = 8,
  colorFrom = "#5BB5C0",
  colorTo = "#0EA5E9",
}: {
  className?: string;
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden",
        className
      )}
    >
      <div
        className="absolute inset-[-1px] rounded-[inherit] p-[1.5px]"
        style={{
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
          WebkitMaskComposite: "xor",
        }}
      >
        <div
          className="absolute left-1/2 top-1/2 aspect-square w-[220%] -translate-x-1/2 -translate-y-1/2 animate-[calyx-spin_var(--beam-duration)_linear_infinite]"
          style={
            {
              "--beam-duration": `${duration}s`,
              background: `conic-gradient(from 0deg, transparent 0deg, transparent 275deg, ${colorFrom} 315deg, ${colorTo} 345deg, transparent 360deg)`,
            } as React.CSSProperties
          }
        />
      </div>
    </div>
  );
}
