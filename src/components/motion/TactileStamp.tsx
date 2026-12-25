"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { playStamp } from "@/lib/sound/sfx";
import { cn } from "@/lib/utils";

/**
 * Physical 3D Rubber Stamp Button (mortspace/stamp + Neo-Brutalist tactile detent).
 * Presses down with weighty spring recoil, ink ripple, and optional procedural stamp sound.
 */
export function TactileStampButton({
  stamped,
  label = "Mark Done",
  stampedLabel = "Stamped",
  onStamp,
  className,
}: {
  stamped: boolean;
  label?: string;
  stampedLabel?: string;
  onStamp: () => void;
  className?: string;
}) {
  const [rippling, setRippling] = useState(false);

  const handleClick = () => {
    playStamp();
    setRippling(true);
    onStamp();
    window.setTimeout(() => setRippling(false), 460);
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      whileHover={{ y: -1.5 }}
      whileTap={{ y: 2, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 520, damping: 22 }}
      className={cn(
        "relative inline-flex items-center gap-1.5 overflow-hidden rounded-lg border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider select-none cursor-pointer transition-colors",
        stamped
          ? "border-emerald-600 bg-emerald-500/15 text-emerald-700 shadow-[2px_2px_0px_0px_rgba(16,185,129,0.45)] dark:border-emerald-400 dark:text-emerald-300"
          : "border-zinc-900 bg-white text-zinc-900 shadow-[2px_2px_0px_0px_#18181b] hover:bg-zinc-900 hover:text-white dark:border-[#5BB5C0] dark:bg-[#0D1619] dark:text-[#9AD8E0] dark:shadow-[2px_2px_0px_0px_rgba(91,181,192,0.45)] dark:hover:bg-[#134E5E] dark:hover:text-white",
        className
      )}
    >
      <AnimatePresence>
        {rippling && (
          <motion.span
            initial={{ scale: 0.2, opacity: 0.65 }}
            animate={{ scale: 3.2, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.44, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 m-auto h-6 w-6 rounded-full bg-emerald-400/50"
          />
        )}
      </AnimatePresence>
      <motion.span
        key={stamped ? "done" : "todo"}
        initial={{ scale: 0.6, rotate: -18 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 18 }}
        className="relative z-10 inline-flex items-center gap-1.5"
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
        {stamped ? stampedLabel : label}
      </motion.span>
    </motion.button>
  );
}
