import React from "react";
import { cn } from "@/lib/utils";

export function CalyxLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-6 w-6", className)}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="25"
        height="25"
        rx="6"
        fill="#111113"
        stroke="#27272A"
        strokeWidth="1.2"
      />
      <path
        d="M17.5 9.25C16.45 8.45 15.15 8 13.75 8C10.3 8 7.5 10.7 7.5 14C7.5 17.3 10.3 20 13.75 20C15.15 20 16.45 19.55 17.5 18.75"
        stroke="#FAFAFA"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="18.75" cy="14" r="2.25" fill="#F59E0B" />
    </svg>
  );
}
