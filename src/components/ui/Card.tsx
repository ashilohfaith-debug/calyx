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
        "rounded-xl border border-[#DCE3E7] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-[#182A30] dark:bg-[#0B1114] dark:shadow-none transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        interactive &&
          "hover:-translate-y-[2px] hover:border-[#B6C6CE] hover:bg-[#FFFFFF] hover:shadow-[0_10px_24px_-12px_rgba(14,116,144,0.16)] active:translate-y-0 active:scale-[0.99] dark:hover:border-[#2C4E58] dark:hover:bg-[#111B1F] dark:hover:shadow-[0_10px_28px_-14px_rgba(91,181,192,0.22)]",
        className
      )}
    >
      {children}
    </div>
  );
}
