"use client";

import React from "react";
import { motion } from "motion/react";
import { LucideIcon } from "lucide-react";
import { DotPattern } from "@/components/motion/DotPattern";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/80 dark:border-[#1B2C31] dark:bg-[#0A0E10] px-6 py-12 text-center"
    >
      <DotPattern className="text-zinc-300/60 dark:text-[#213B42]/45" />
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 24, delay: 0.05 }}
        className="relative z-10 mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-500 shadow-sm dark:border-[#1E333A] dark:bg-[#0F1618] dark:text-[#5BB5C0]"
      >
        <Icon className="h-4.5 w-4.5" />
      </motion.div>
      <p className="relative z-10 text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        {title}
      </p>
      <p className="relative z-10 mt-1 max-w-xs text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        {description}
      </p>
      {action && <div className="relative z-10 mt-4">{action}</div>}
    </motion.div>
  );
}
