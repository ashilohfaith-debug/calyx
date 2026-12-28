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
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium select-none transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[0.5px] active:translate-y-0 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490]/40 dark:focus-visible:ring-[#5BB5C0]/50 disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
        size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-xs",
        variant === "primary" &&
          "bg-[#0E7490] text-white font-semibold border border-[#0B5E75] hover:bg-[#0B627A] shadow-[2px_2px_0px_0px_rgba(14,116,144,0.28)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:bg-[#134E5E] dark:text-white dark:border-[#1F6A7D] dark:hover:bg-[#186073] dark:shadow-[2px_2px_0px_0px_rgba(91,181,192,0.3)] dark:active:shadow-none",
        variant === "secondary" &&
          "bg-white text-[#0F172A] border border-[#DCE3E7] hover:bg-[#EEF3F5] hover:border-[#C2CFD6] dark:bg-[#111B1F] dark:text-slate-200 dark:border-[#1E3137] dark:hover:bg-[#162328] dark:hover:border-[#2C4750]",
        variant === "ghost" &&
          "bg-transparent text-[#526270] hover:text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#8FA3AD] dark:hover:text-[#9AD8E0] dark:hover:bg-[#111B1F]",
        variant === "danger" &&
          "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/35 dark:hover:bg-rose-500/25",
        className
      )}
    >
      {children}
    </button>
  );
}
