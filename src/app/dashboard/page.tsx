"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Badge,
  getApplicationTone,
  getLifecycleTone,
  getPriorityTone,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NumberTicker } from "@/components/ui/NumberTicker";
import {
  formatCountdownLabel,
  formatDateOnly,
  formatISTDateTime,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";

export default function DashboardPage() {
  const { hackathons, milestones, tasks, members, nowMs, updateMilestoneStatus } =
    useCalyx();

  const activeHackathons = hackathons.filter(
    (h) => h.lifecycleStatus !== "Completed" && h.lifecycleStatus !== "Withdrawn"
  );

  const pendingMilestones = milestones
    .filter((m) => m.status === "pending")
    .map((m) => ({
      ...m,
      daysRemaining: getDaysRemainingIST({
        isAllDay: m.isAllDay,
        dateOnly: m.dateOnly,
        dueAt: m.dueAt,
        nowMs,
      }),
    }))
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));

  const nextDeadline = pendingMilestones[0];
  const nextHackathon = nextDeadline
    ? hackathons.find((h) => h.id === nextDeadline.hackathonId)
    : undefined;

  const openTasks = tasks.filter((t) => t.status !== "Completed");
  const urgentOrOverdueTasks = openTasks.filter((t) => {
    const days = getDaysRemainingIST({
      isAllDay: true,
      dateOnly: t.dueDateOnly,
      nowMs,
    });
    return t.priority === "Urgent" || (days !== null && days <= 1);
  });

  return (
    <AppShell
      title="Command Center"
      subtitle="Stay organized. Never miss an opportunity."
      actions={
        <Link href="/hackathons">
          <Button variant="primary" size="sm">
            <Plus className="h-3.5 w-3.5" />
            New Hackathon
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Next Deadline Spotlight */}
        {nextDeadline && (
          <Card className="relative overflow-hidden border-sky-200 dark:border-cyan-500/25 bg-white dark:bg-[#0A0E10] p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-2 w-2 rounded-full bg-sky-400 dark:bg-[#134E5E]" />
                  <span className="text-[11px] font-medium uppercase tracking-wider text-sky-600 dark:text-[#8CD2DC]">
                    Next Up · {formatCountdownLabel(nextDeadline.daysRemaining)}
                  </span>
                </div>
                <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {nextDeadline.title}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {nextHackathon?.name ?? "Hackathon"} ·{" "}
                  <span className="font-mono text-zinc-700 dark:text-zinc-300">
                    {nextDeadline.isAllDay
                      ? formatDateOnly(nextDeadline.dateOnly)
                      : `${formatISTDateTime(nextDeadline.dueAt)} IST`}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => updateMilestoneStatus(nextDeadline.id, "completed")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Mark Done
                </Button>
                {nextHackathon && (
                  <Link href={`/hackathons/${nextHackathon.id}`}>
                    <Button size="sm" variant="ghost">
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Compact KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Active Hackathons</p>
            <div className="mt-2 flex items-baseline justify-between">
              <NumberTicker
                value={activeHackathons.length}
                className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
              />
              <Trophy className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Upcoming Deadlines</p>
            <div className="mt-2 flex items-baseline justify-between">
              <NumberTicker
                value={pendingMilestones.length}
                className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
              />
              <CalendarClock className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Open Tasks</p>
            <div className="mt-2 flex items-baseline justify-between">
              <NumberTicker
                value={openTasks.length}
                className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
              />
              <Clock className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Needs Attention</p>
            <div className="mt-2 flex items-baseline justify-between">
              <NumberTicker
                value={urgentOrOverdueTasks.length}
                className="font-mono text-2xl font-semibold tracking-tight text-zinc-600 dark:text-zinc-300"
              />
              <AlertCircle className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
            </div>
          </Card>
        </div>

        {/* Main 2-Column Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Approaching Milestones */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Approaching Milestones
              </h3>
              <Link
                href="/calendar"
                className="text-xs text-sky-600 dark:text-[#5BB5C0] hover:text-sky-600 dark:text-[#8CD2DC] transition-colors"
              >
                Open Calendar →
              </Link>
            </div>
            <Card className="divide-y divide-white/[0.06]">
              {pendingMilestones.slice(0, 5).map((ms) => {
                const hack = hackathons.find((h) => h.id === ms.hackathonId);
                const owner = members.find((m) => m.id === ms.assignedMemberId);
                const urgent = ms.daysRemaining !== null && ms.daysRemaining <= 2;
                return (
                  <div
                    key={ms.id}
                    className="flex items-center justify-between gap-3 p-3.5 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateMilestoneStatus(ms.id, "completed")}
                          title="Complete milestone"
                          className="h-4 w-4 shrink-0 rounded-full border border-white/20 hover:border-emerald-400 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                        />
                        <Link
                          href={`/hackathons/${ms.hackathonId}`}
                          className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:text-sky-600 dark:text-[#8CD2DC] transition-colors"
                        >
                          {ms.title}
                        </Link>
                      </div>
                      <p className="pl-6 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {hack?.name ?? "Hackathon"}
                        {owner ? ` · ${owner.displayName}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={urgent ? "amber" : "neutral"}>
                        {formatCountdownLabel(ms.daysRemaining)}
                      </Badge>
                    </div>
                  </div>
                );
              })}
              {pendingMilestones.length === 0 && (
                <p className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  All milestones are completed.
                </p>
              )}
            </Card>
          </div>

          {/* Pending Tasks & Ownership */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Active Tasks
              </h3>
              <Link
                href="/tasks"
                className="text-xs text-sky-600 dark:text-[#5BB5C0] hover:text-sky-600 dark:text-[#8CD2DC] transition-colors"
              >
                Kanban Board →
              </Link>
            </div>
            <Card className="divide-y divide-white/[0.06]">
              {openTasks.slice(0, 5).map((task) => {
                const assignee = members.find((m) => m.id === task.assignedTo);
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 p-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {task.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {assignee ? assignee.displayName : "Unassigned"} ·{" "}
                        {task.status}
                      </p>
                    </div>
                    <Badge tone={getPriorityTone(task.priority)}>
                      {task.priority}
                    </Badge>
                  </div>
                );
              })}
            </Card>
          </div>
        </div>

        {/* Active Hackathons Pipeline */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Active Hackathons
            </h3>
            <Link
              href="/hackathons"
              className="text-xs text-sky-600 dark:text-[#5BB5C0] hover:text-sky-600 dark:text-[#8CD2DC] transition-colors"
            >
              View All →
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {activeHackathons.map((hack) => (
              <Link key={hack.id} href={`/hackathons/${hack.id}`}>
                <Card interactive className="p-4 h-full flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                        {hack.name}
                      </h4>
                      <span className="rounded border border-zinc-200 dark:border-[#162226] px-1.5 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:text-zinc-400">
                        {hack.mode}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                      {hack.organizer} · {formatDateOnly(hack.eventStartAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={getLifecycleTone(hack.lifecycleStatus)}>
                      {hack.lifecycleStatus}
                    </Badge>
                    <Badge tone={getApplicationTone(hack.applicationStatus)}>
                      {hack.applicationStatus}
                    </Badge>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
