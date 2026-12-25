"use client";

import React, { useEffect, useState } from "react";
import { APP_TIMEZONE } from "@/lib/dates/ist";

/**
 * Live ticking Asia/Kolkata clock (client-only to prevent hydration mismatch).
 */
export function LiveClockIST() {
  const [timeStr, setTimeStr] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      const formatted = new Intl.DateTimeFormat("en-IN", {
        timeZone: APP_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
      setTimeStr(formatted);
    };
    const initial = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 15000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <span
      title="India Standard Time (Asia/Kolkata)"
      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-zinc-600 dark:border-[#183036] dark:bg-[#0A1417] dark:text-[#76C4CE]"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#5BB5C0] animate-pulse" />
      {timeStr ? `${timeStr} IST` : "IST"}
    </span>
  );
}
