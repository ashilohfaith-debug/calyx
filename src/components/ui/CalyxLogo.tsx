"use client";

import React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Bespoke Calyx botanical-geometry emblem:
 * Four precision sepal blades cupping an active telemetry core.
 * Petals bloom slightly and rotate with spring physics on hover.
 */
export function CalyxLogo({
  className,
  animated = true,
}: {
  className?: string;
  animated?: boolean;
}) {
  return (
    <motion.svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-7 w-7 shrink-0 overflow-visible", className)}
      initial={animated ? { rotate: -18, scale: 0.9, opacity: 0 } : false}
      animate={animated ? { rotate: 0, scale: 1, opacity: 1 } : false}
      whileHover={animated ? { rotate: 45, scale: 1.08 } : undefined}
      whileTap={animated ? { scale: 0.92 } : undefined}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="calyx-petal-a" x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#5BB5C0" />
        </linearGradient>
        <linearGradient id="calyx-petal-b" x1="30" y1="6" x2="6" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
      </defs>

      {/* Outer precision ring hairline */}
      <circle
        cx="18"
        cy="18"
        r="16"
        className="stroke-zinc-900/10 dark:stroke-[#5BB5C0]/20"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Top sepal */}
      <path
        d="M18 3.5C20.9 7.8 21.4 11.7 18 15.2C14.6 11.7 15.1 7.8 18 3.5Z"
        fill="url(#calyx-petal-a)"
      />
      {/* Bottom sepal */}
      <path
        d="M18 32.5C15.1 28.2 14.6 24.3 18 20.8C21.4 24.3 20.9 28.2 18 32.5Z"
        fill="url(#calyx-petal-a)"
        fillOpacity="0.82"
      />
      {/* Left sepal */}
      <path
        d="M3.5 18C7.8 15.1 11.7 14.6 15.2 18C11.7 21.4 7.8 20.9 3.5 18Z"
        fill="url(#calyx-petal-b)"
        fillOpacity="0.88"
      />
      {/* Right sepal */}
      <path
        d="M32.5 18C28.2 20.9 24.3 21.4 20.8 18C24.3 14.6 28.2 15.1 32.5 18Z"
        fill="url(#calyx-petal-b)"
      />

      {/* Precision diagonal micro-spurs */}
      <path
        d="M9.5 9.5L13.2 13.2M26.5 9.5L22.8 13.2M9.5 26.5L13.2 22.8M26.5 26.5L22.8 22.8"
        className="stroke-zinc-900/35 dark:stroke-cyan-300/45"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Living core diamond */}
      <rect
        x="15.3"
        y="15.3"
        width="5.4"
        height="5.4"
        rx="1.4"
        transform="rotate(45 18 18)"
        className="fill-zinc-950 dark:fill-white"
      />
      <circle cx="18" cy="18" r="1.45" fill="#5BB5C0" />
    </motion.svg>
  );
}
