import React from "react";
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
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
        size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-xs",
        variant === "primary" &&
          "bg-amber-500 text-zinc-950 font-semibold hover:bg-amber-400 border border-amber-400/40",
        variant === "secondary" &&
          "bg-[#17171A] text-zinc-200 border border-[#27272A] hover:bg-[#1F1F24] hover:border-[#3F3F46] hover:text-white",
        variant === "ghost" &&
          "bg-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]",
        variant === "danger" &&
          "bg-rose-500/10 text-rose-300 border border-rose-500/25 hover:bg-rose-500/20",
        className
      )}
    >
      {children}
    </button>
  );
}
