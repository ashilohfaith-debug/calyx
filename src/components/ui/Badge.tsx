import React from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "amber" | "emerald" | "rose" | "sky";

const TONE_MAP: Record<Tone, string> = {
  neutral: "bg-[#18181B] text-zinc-300 border-[#27272A]",
  amber: "bg-amber-500/10 text-amber-300 border-amber-500/25",
  emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
  rose: "bg-rose-500/10 text-rose-300 border-rose-500/25",
  sky: "bg-sky-500/10 text-sky-300 border-sky-500/25",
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
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight whitespace-nowrap",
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
