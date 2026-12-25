import React from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "amber" | "emerald" | "rose" | "sky";

const TONE_MAP: Record<Tone, string> = {
  neutral:
    "bg-slate-100 text-slate-700 border-[#DCE3E7] dark:bg-[#111B1F] dark:text-slate-300 dark:border-[#1E3137]",
  amber:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  emerald:
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  rose:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  sky:
    "bg-cyan-50 text-[#0E7490] border-cyan-200 dark:bg-[#0E2F36] dark:text-[#8CD2DC] dark:border-[#1B4B55]",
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
      return "sky";
    case "Evaluating":
    case "Interested":
      return "amber";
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
