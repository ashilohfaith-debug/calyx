"use client";

import React, { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 3D Perspective Tilt + Specular Sheen Card (origin-space / tactile experimental).
 * Uses GPU transform springs for buttery 60 FPS tilt without layout thrashing.
 */
export function TiltCard({
  children,
  className,
  maxTilt = 6,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);
  const glowOpacity = useMotionValue(0);

  const rotateX = useSpring(rawX, { stiffness: 260, damping: 22 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 22 });
  const sheen = useMotionTemplate`radial-gradient(240px circle at ${glowX}% ${glowY}%, rgba(91, 181, 192, 0.16), transparent 72%)`;

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * maxTilt * 2);
    rawX.set((0.5 - py) * maxTilt * 2);
    glowX.set(px * 100);
    glowY.set(py * 100);
    glowOpacity.set(1);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
    glowOpacity.set(0);
  };

  return (
    <div style={{ perspective: 900 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className={cn(
          "relative h-full overflow-hidden rounded-xl border border-[#DCE3E7] bg-white shadow-[3px_3px_0px_0px_rgba(15,23,42,0.05)] transition-shadow duration-200 hover:border-[#0E7490]/40 hover:shadow-[4px_6px_22px_-8px_rgba(14,116,144,0.18)] dark:border-[#182A30] dark:bg-[#0B1114] dark:shadow-[3px_3px_0px_0px_rgba(91,181,192,0.07)] dark:hover:border-[#1F6A7D] dark:hover:shadow-[4px_8px_28px_-10px_rgba(91,181,192,0.24)]",
          className
        )}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{ background: sheen, opacity: glowOpacity }}
        />
        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
}
