"use client";

import React from "react";
import { playClick } from "@/lib/sound/sfx";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    playClick();
    onClick?.(e);
  };

  return (
    <button
      {...props}
      onClick={handleClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium select-none transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[0.5px] active:translate-y-0 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-cyan-400/50 disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
        size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-xs",
        variant === "primary" &&
          "bg-black text-white font-semibold hover:bg-zinc-800 border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,0.2)] hover:shadow-[3px_3px_0px_0px_rgba(0,0,0,0.24)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:bg-[#134E5E] dark:text-white dark:border-[#1F6A7D] dark:hover:bg-[#186073] dark:shadow-[2px_2px_0px_0px_rgba(91,181,192,0.3)] dark:hover:shadow-[3px_3px_0px_0px_rgba(91,181,192,0.38)] dark:active:shadow-none",
        variant === "secondary" &&
          "bg-zinc-100 text-zinc-700 border border-zinc-200 hover:bg-zinc-200 hover:border-zinc-300 hover:text-zinc-900 dark:bg-[#0F1618] dark:text-zinc-200 dark:border-[#1B2C31] dark:hover:bg-[#152024] dark:hover:border-[#29434B]",
        variant === "ghost" &&
          "bg-transparent text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-cyan-300 dark:hover:bg-[#0D1619]",
        variant === "danger" &&
          "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 dark:bg-rose-600/20 dark:text-rose-300 dark:border-rose-500/35 dark:hover:bg-rose-600/30",
        className
      )}
    >
      {children}
    </button>
  );
}
