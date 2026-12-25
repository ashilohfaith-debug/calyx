"use client";

import React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Arwes-inspired precision HUD frame with animated vector corner brackets.
 * Clean in both Light & Dark themes — zero neon clutter.
 */
export function HudFrame({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative rounded-2xl border border-zinc-200/90 bg-white dark:border-[#182B31] dark:bg-[#090E10] transition-colors duration-200 hover:border-sky-400/50 dark:hover:border-[#5BB5C0]/55",
        className
      )}
    >
      {/* 4 Animated Precision Corner Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-zinc-900 dark:border-[#5BB5C0] rounded-tl-md transition-all duration-200 group-hover:h-4 group-hover:w-4"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 border-zinc-900 dark:border-[#5BB5C0] rounded-tr-md transition-all duration-200 group-hover:h-4 group-hover:w-4"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 border-zinc-900 dark:border-[#5BB5C0] rounded-bl-md transition-all duration-200 group-hover:h-4 group-hover:w-4"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-zinc-900 dark:border-[#5BB5C0] rounded-br-md transition-all duration-200 group-hover:h-4 group-hover:w-4"
      />

      {label && (
        <span className="pointer-events-none absolute -top-2.5 left-4 rounded border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-zinc-500 dark:border-[#1E363E] dark:bg-[#090E10] dark:text-[#6EC2CC]">
          {label}
        </span>
      )}

      {children}
    </motion.div>
  );
}
