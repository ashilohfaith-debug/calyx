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
        <div className="flex items-center gap-2 rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] px-3.5 py-2.5 text-[11px] text-[#526270] dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#8FA3AD]">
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
                  className="pointer-events-none absolute left-[29px] top-6 bottom-6 w-px bg-[#DCE3E7] dark:bg-[#182A30]"
                />
              )}
              <div className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]">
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
                      className="flex items-start justify-between gap-4 p-4 transition-colors hover:bg-[#EEF3F5]/70 dark:hover:bg-[#111B1F]/70"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ring-2 ring-[#FFFFFF] dark:ring-[#0B1114]"
                          style={{
                            backgroundColor: actor?.accentColor ?? "#F59E0B",
                          }}
                        >
                          {actor?.avatarInitials ??
                            item.actorName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs text-[#526270] dark:text-[#8FA3AD] leading-relaxed">
                            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {item.actorName}
                            </span>{" "}
                            · {item.summary}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">
                              {item.actionType.replace("_", " ")}
                            </Badge>
                            <span className="font-mono text-[10px] text-[#526270] dark:text-[#8FA3AD]">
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
