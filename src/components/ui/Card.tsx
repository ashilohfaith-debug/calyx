import React from "react";
import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-200 bg-white dark:border-[#162226] dark:bg-[#0A0E10] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        interactive &&
          "hover:-translate-y-[2px] hover:border-zinc-300 hover:bg-zinc-50/70 hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.12)] active:translate-y-0 active:scale-[0.99] dark:hover:border-cyan-500/40 dark:hover:bg-[#0D1417] dark:hover:shadow-[0_10px_28px_-14px_rgba(91,181,192,0.22)]",
        className
      )}
    >
      {children}
    </div>
  );
}
