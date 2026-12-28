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
    if (n.hackathonId?.startsWith("team-")) return "/team";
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
            title={filter === "unread" ? "You're all caught up" : "No notifications yet"}
            description={
              filter === "unread"
                ? "No unread notifications right now."
                : "Deadline reminders, assignments, and milestone updates will appear here."
            }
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
                        ? "bg-[#0E7490]/[0.05] hover:bg-[#0E7490]/[0.08] dark:bg-[#111B1F]/90 dark:hover:bg-[#111B1F]"
                        : "hover:bg-[#EEF3F5]/70 dark:hover:bg-[#111B1F]/50"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.isRead && (
                          <span
                            aria-label="Unread"
                            className="h-2 w-2 shrink-0 rounded-full bg-[#0E7490] ring-4 ring-[#0E7490]/15 dark:bg-[#5BB5C0] dark:ring-[#5BB5C0]/20"
                          />
                        )}
                        <p
                          className={`text-xs ${
                            !n.isRead
                              ? "font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                              : "font-medium text-[#0F172A]/85 dark:text-[#F1F5F9]/85"
                          }`}
                        >
                          {n.title}
                        </p>
                        <Badge tone={!n.isRead ? "sky" : "neutral"}>
                          {n.type.replaceAll("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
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
                            if (!n.isRead) markNotificationRead(n.id);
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
