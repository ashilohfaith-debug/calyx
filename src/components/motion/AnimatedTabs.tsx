"use client";

import React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Animate UI-inspired sliding pill tab control with spring physics.
 */
export function AnimatedTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId = "calyx-tab-pill",
  className,
}: {
  items: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
  layoutId?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-[#1B2C31] dark:bg-[#0B1215]",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            className={cn(
              "relative rounded-lg px-3 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer",
              active
                ? "text-white dark:text-[#E6F7F9]"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-zinc-900 dark:bg-[#134E5E] shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.label}
              {item.count !== undefined && (
                <span
                  className={cn(
                    "font-mono text-[10px]",
                    active ? "opacity-85" : "text-zinc-400 dark:text-zinc-500"
                  )}
                >
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
