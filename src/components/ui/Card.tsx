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
        "rounded-xl border border-zinc-200 bg-white dark:border-[#162226] dark:bg-[#0A0E10]",
        interactive &&
          "transition-colors duration-150 hover:border-zinc-300 hover:bg-zinc-50/70 dark:hover:border-cyan-500/40 dark:hover:bg-[#0D1417]",
        className
      )}
    >
      {children}
    </div>
  );
}
