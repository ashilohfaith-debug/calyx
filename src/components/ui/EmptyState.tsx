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
      className="relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE3E7] bg-white dark:border-[#182A30] dark:bg-[#0B1114] px-6 py-12 text-center"
    >
      <DotPattern className="text-[#DCE3E7] dark:text-[#182A30]" />
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 24, delay: 0.05 }}
        className="relative z-10 mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE3E7] bg-[#EEF3F5] text-[#0E7490] shadow-sm dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#5BB5C0]"
      >
        <Icon className="h-4.5 w-4.5" />
      </motion.div>
      <p className="relative z-10 text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
        {title}
      </p>
      <p className="relative z-10 mt-1 max-w-xs text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
        {description}
      </p>
      {action && <div className="relative z-10 mt-4">{action}</div>}
    </motion.div>
  );
}
