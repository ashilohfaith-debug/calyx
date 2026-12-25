"use client";

import React from "react";
import { motion } from "motion/react";
import { Activity as ActivityIcon, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HudFrame } from "@/components/motion/HudFrame";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRelativeTime } from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";

export default function ActivityPage() {
  const { activities, members, nowMs } = useCalyx();

  return (
    <AppShell
      title="Team Activity"
      subtitle="Chronological log of trusted workspace operations."
    >
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-[11px] text-zinc-600 dark:border-[#182B31] dark:bg-[#0B1215] dark:text-zinc-400">
          <Shield className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
          <span>
            In production, activity events are written exclusively by Cloud Functions
            and cannot be fabricated by clients.
          </span>
        </div>

        {activities.length === 0 ? (
          <EmptyState
            icon={ActivityIcon}
            title="No activity yet"
            description="Team actions on hackathons, milestones, and tasks will appear here."
          />
        ) : (
          <HudFrame label="AUDIT STREAM" className="overflow-hidden">
            <div className="relative">
              {activities.length > 1 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[29px] top-6 bottom-6 w-px bg-zinc-200 dark:bg-[#1B2F36]"
                />
              )}
              <div className="divide-y divide-zinc-100 dark:divide-[#162226]">
                {activities.map((item, idx) => {
                  const actor = members.find((m) => m.id === item.actorId);
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.28,
                        delay: Math.min(idx * 0.04, 0.36),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex items-start justify-between gap-4 p-4 transition-colors hover:bg-zinc-50/70 dark:hover:bg-[#0E181B]/70"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ring-2 ring-white dark:ring-[#090E10]"
                          style={{
                            backgroundColor: actor?.accentColor ?? "#F59E0B",
                          }}
                        >
                          {actor?.avatarInitials ??
                            item.actorName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {item.actorName}
                            </span>{" "}
                            · {item.summary}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">
                              {item.actionType.replace("_", " ")}
                            </Badge>
                            <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                              {formatRelativeTime(item.createdAt, nowMs)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </HudFrame>
        )}
      </div>
    </AppShell>
  );
}
