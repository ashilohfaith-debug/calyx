"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Bell } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { HudFrame } from "@/components/motion/HudFrame";
import { TactileStampButton } from "@/components/motion/TactileStamp";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRelativeTime } from "@/lib/dates/ist";
import { playClick } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    nowMs,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCalyx();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const visible = notifications.filter((n) =>
    filter === "unread" ? !n.isRead : true
  );

  const getTargetHref = (n: (typeof notifications)[number]) => {
    if (n.entityType === "task") return "/tasks";
    if (n.hackathonId) return `/hackathons/${n.hackathonId}`;
    return "/calendar";
  };

  return (
    <AppShell
      title="Notifications"
      subtitle="Deadline reminders, assignments, and milestone updates."
      actions={
        unreadCount > 0 ? (
          <TactileStampButton
            stamped={false}
            label="Mark All Read"
            stampedLabel="All Read"
            onStamp={markAllNotificationsRead}
          />
        ) : undefined
      }
    >
      <div className="space-y-4 max-w-3xl">
        <AnimatedTabs
          layoutId="notifications-filter-tab"
          value={filter}
          onChange={(next) => {
            playClick();
            setFilter(next);
          }}
          items={[
            { value: "all", label: "All", count: notifications.length },
            { value: "unread", label: "Unread", count: unreadCount },
          ]}
        />

        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="No unread notifications right now."
          />
        ) : (
          <HudFrame label="SIGNAL INBOX" className="overflow-hidden">
            <div className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]">
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((n) => (
                  <motion.div
                    key={n.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 18, transition: { duration: 0.18 } }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                      !n.isRead
                        ? "bg-[#0E7490]/[0.06] dark:bg-[#111B1F]/80"
                        : "hover:bg-[#EEF3F5]/70 dark:hover:bg-[#111B1F]/50"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.isRead && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#0E7490] dark:bg-[#5BB5C0]" />
                        )}
                        <p className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {n.title}
                        </p>
                        <Badge tone="neutral">{n.type.replace("_", " ")}</Badge>
                      </div>
                      <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                        {n.body}
                      </p>
                      <p className="font-mono text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                        {formatRelativeTime(n.createdAt, nowMs)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!n.isRead && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            playClick();
                            markNotificationRead(n.id);
                          }}
                        >
                          Mark read
                        </Button>
                      )}
                      <Link href={getTargetHref(n)}>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            playClick();
                            markNotificationRead(n.id);
                          }}
                        >
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </HudFrame>
        )}
      </div>
    </AppShell>
  );
}
