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
        "rounded-xl border border-[#222226] bg-[#111113]",
        interactive &&
          "transition-colors duration-150 hover:border-[#323238] hover:bg-[#151518]",
        className
      )}
    >
      {children}
    </div>
  );
}
