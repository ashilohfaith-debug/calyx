"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Activity as ActivityIcon, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { HudFrame } from "@/components/motion/HudFrame";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRelativeTime } from "@/lib/dates/ist";
import { playClick } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import type { ActivityItem } from "@/types/calyx";

type ActivityFilter = "all" | "hackathon" | "milestone" | "task";

function getActivityCategory(item: ActivityItem): Exclude<ActivityFilter, "all"> | "other" {
  if (item.entityType === "hackathon") return "hackathon";
  if (item.entityType === "milestone") return "milestone";
  if (item.entityType === "task") return "task";
  return "other";
}

function getActionTone(
  actionType: ActivityItem["actionType"]
): "neutral" | "amber" | "emerald" | "sky" {
  switch (actionType) {
    case "hackathon_added":
      return "sky";
    case "milestone_completed":
    case "task_completed":
      return "emerald";
    case "deadline_updated":
      return "amber";
    default:
      return "neutral";
  }
}

export default function ActivityPage() {
  const { activities, members, nowMs } = useCalyx();
  const [filter, setFilter] = useState<ActivityFilter>("all");

  const counts = useMemo(() => {
    const totals = {
      all: activities.length,
      hackathon: 0,
      milestone: 0,
      task: 0,
    };
    for (const item of activities) {
      const cat = getActivityCategory(item);
      if (cat !== "other") {
        totals[cat] += 1;
      }
    }
    return totals;
  }, [activities]);

  const visible = useMemo(
    () =>
      filter === "all"
        ? activities
        : activities.filter((item) => getActivityCategory(item) === filter),
    [activities, filter]
  );

  const emptyMeta =
    filter === "all"
      ? {
          title: "No activity yet",
          description:
            "Team actions on hackathons, milestones, and tasks will appear here.",
        }
      : {
          title: `No ${filter} activity yet`,
          description: `Actions related to ${filter}s will appear here once recorded.`,
        };

  return (
    <AppShell
      title="Team Activity"
      subtitle="Chronological log of trusted workspace operations."
    >
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2 rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] px-3.5 py-2.5 text-[11px] text-[#526270] dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#8FA3AD]">
          <Shield className="h-3.5 w-3.5 shrink-0 text-[#0E7490] dark:text-[#5BB5C0]" />
          <span>
            In production, activity events are written exclusively by Cloud Functions
            and cannot be fabricated by clients.
          </span>
        </div>

        <AnimatedTabs
          layoutId="activity-filter-tab"
          value={filter}
          onChange={(next) => {
            playClick();
            setFilter(next);
          }}
          items={[
            { value: "all", label: "All", count: counts.all },
            { value: "hackathon", label: "Hackathons", count: counts.hackathon },
            { value: "milestone", label: "Milestones", count: counts.milestone },
            { value: "task", label: "Tasks", count: counts.task },
          ]}
          className="overflow-x-auto max-w-full"
        />

        {visible.length === 0 ? (
          <EmptyState
            icon={ActivityIcon}
            title={emptyMeta.title}
            description={emptyMeta.description}
          />
        ) : (
          <HudFrame label="AUDIT STREAM" className="overflow-hidden">
            <div className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]">
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((item, idx) => {
                  const actor = members.find((m) => m.id === item.actorId);
                  const isFirst = idx === 0;
                  const isLast = idx === visible.length - 1;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10, transition: { duration: 0.16 } }}
                      transition={{
                        duration: 0.28,
                        delay: Math.min(idx * 0.035, 0.32),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="relative flex items-stretch gap-3 px-4 transition-colors hover:bg-[#EEF3F5]/70 dark:hover:bg-[#111B1F]/70"
                    >
                      {/* Self-bounded vertical timeline rail (never overflows first/last row) */}
                      <div className="relative flex w-7 shrink-0 flex-col items-center">
                        {!isFirst && (
                          <span
                            aria-hidden="true"
                            className="w-px h-4.5 bg-[#DCE3E7] dark:bg-[#182A30]"
                          />
                        )}
                        <div
                          className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ring-2 ring-[#FFFFFF] dark:ring-[#0B1114] ${
                            isFirst ? "mt-4.5" : ""
                          }`}
                          style={{
                            backgroundColor: actor?.accentColor ?? "#0E7490",
                          }}
                        >
                          {actor?.avatarInitials ??
                            item.actorName.slice(0, 2).toUpperCase()}
                        </div>
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="w-px flex-1 min-h-4 bg-[#DCE3E7] dark:bg-[#182A30]"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 py-4 space-y-1.5">
                        <p className="text-xs text-[#526270] dark:text-[#8FA3AD] leading-relaxed">
                          <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                            {item.actorName}
                          </span>{" "}
                          · {item.summary}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={getActionTone(item.actionType)}>
                            {item.actionType.replaceAll("_", " ")}
                          </Badge>
                          <span className="font-mono text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                            {formatRelativeTime(item.createdAt, nowMs)}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </HudFrame>
        )}
      </div>
    </AppShell>
  );
}
