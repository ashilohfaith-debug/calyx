"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, CheckCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRelativeTime } from "@/lib/dates/ist";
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
          <Button
            variant="secondary"
            size="sm"
            onClick={markAllNotificationsRead}
          >
            <CheckCheck className="h-3.5 w-3.5 text-emerald-400" />
            Mark All Read
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === "all"
                ? "bg-sky-50 dark:bg-[#0D2E35] text-sky-700 dark:text-[#9AD8E0] border border-sky-200 dark:border-[#1B4B55]"
                : "bg-white dark:bg-[#0A0E10] text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-[#162226]"
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === "unread"
                ? "bg-sky-50 dark:bg-[#0D2E35] text-sky-700 dark:text-[#9AD8E0] border border-sky-200 dark:border-[#1B4B55]"
                : "bg-white dark:bg-[#0A0E10] text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-[#162226]"
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="No unread notifications right now."
          />
        ) : (
          <Card className="divide-y divide-white/[0.06]">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                  !n.isRead ? "bg-sky-50/40 dark:bg-teal-950/20" : ""
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!n.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-sky-400 dark:bg-[#134E5E]" />
                    )}
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">{n.title}</p>
                    <Badge tone="neutral">{n.type.replace("_", " ")}</Badge>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{n.body}</p>
                  <p className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                    {formatRelativeTime(n.createdAt, nowMs)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.isRead && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Mark read
                    </Button>
                  )}
                  <Link href={getTargetHref(n)}>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
