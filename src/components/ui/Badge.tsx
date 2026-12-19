import React from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "amber" | "emerald" | "rose" | "sky";

const TONE_MAP: Record<Tone, string> = {
  neutral:
    "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-[#0F1618] dark:text-zinc-300 dark:border-[#1B2C31]",
  amber:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-[#0E2F36] dark:text-[#9AD8E0] dark:border-[#1B4B55]",
  emerald:
    "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-[#0D3840] dark:text-[#8CD2DC] dark:border-[#1D5B67]",
  rose:
    "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-[#131E22] dark:text-zinc-300 dark:border-[#1B2C31]",
  sky:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-[#11424C] dark:text-[#B5E8EE] dark:border-[#1F6472]",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight whitespace-nowrap transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function getLifecycleTone(status: string): Tone {
  switch (status) {
    case "In Progress":
    case "Registered":
      return "emerald";
    case "Applied":
      return "amber";
    case "Evaluating":
    case "Interested":
      return "sky";
    case "Completed":
      return "neutral";
    case "Withdrawn":
      return "rose";
    default:
      return "neutral";
  }
}

export function getApplicationTone(status: string): Tone {
  switch (status) {
    case "Accepted":
    case "Shortlisted":
      return "emerald";
    case "Submitted":
    case "Under Review":
      return "sky";
    case "Preparing Application":
      return "amber";
    case "Rejected":
      return "rose";
    default:
      return "neutral";
  }
}

export function getPriorityTone(priority: string): Tone {
  switch (priority) {
    case "Urgent":
      return "rose";
    case "High":
      return "amber";
    case "Medium":
      return "sky";
    default:
      return "neutral";
  }
}
