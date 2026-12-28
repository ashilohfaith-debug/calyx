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
        "inline-flex items-center gap-1 rounded-xl border border-[#DCE3E7] bg-[#EEF3F5] p-1 dark:border-[#182A30] dark:bg-[#070C0E]",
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
                ? "text-white dark:text-[#F1F5F9]"
                : "text-[#526270] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9]"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[#0E7490] dark:bg-[#134E5E] dark:border dark:border-[#1F6A7D] shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.label}
              {item.count !== undefined && (
                <span
                  className={cn(
                    "font-mono text-[10px]",
                    active ? "opacity-85" : "text-[#526270]/80 dark:text-[#8FA3AD]/80"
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
