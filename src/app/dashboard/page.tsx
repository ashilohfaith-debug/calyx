"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Clock,
  Plus,
  Trophy,
  Video,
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
import { AmbientMesh } from "@/components/motion/AmbientMesh";
import { BlurText } from "@/components/motion/BlurText";
import { BorderBeam } from "@/components/motion/BorderBeam";
import { DotPattern } from "@/components/motion/DotPattern";
import { HudFrame } from "@/components/motion/HudFrame";
import { Magnetic } from "@/components/motion/Magnetic";
import {
  ScrollReveal,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion/ScrollReveal";
import { TactileStampButton } from "@/components/motion/TactileStamp";
import { TiltCard } from "@/components/motion/TiltCard";
import {
  formatCountdownLabel,
  formatDateOnly,
  formatISTDateTime,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";

export default function DashboardPage() {
  const {
    hackathons,
    milestones,
    tasks,
    meetings,
    research,
    members,
    currentMember,
    nowMs,
    updateMilestoneStatus,
  } = useCalyx();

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
  const upcomingMeetings = meetings.filter((m) => m.status === "scheduled");

  return (
    <AppShell
      title="Command Center"
      subtitle="Stay organized. Never miss an opportunity."
      actions={
        <Magnetic strength={0.18}>
          <Link href="/hackathons">
            <Button variant="primary" size="sm">
              <Plus className="h-3.5 w-3.5" />
              New Hackathon
            </Button>
          </Link>
        </Magnetic>
      }
    >
      <div className="space-y-6">
        {/* Hero Command Banner */}
        <HudFrame label="MISSION CONTROL">
          <div className="relative overflow-hidden rounded-2xl p-6">
            <DotPattern className="text-zinc-300/60 dark:text-[#1D353C]/50" />
            <AmbientMesh className="opacity-55 dark:opacity-70" />
            <BorderBeam duration={11} colorFrom="#5BB5C0" colorTo="#0EA5E9" />

            <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50/90 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sky-600 dark:border-[#1E333A] dark:bg-[#0D1619] dark:text-[#5BB5C0]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {nextDeadline
                    ? `Next up · ${formatCountdownLabel(nextDeadline.daysRemaining)}`
                    : "All clear · Ready to build"}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  <BlurText
                    text={
                      nextDeadline
                        ? nextDeadline.title
                        : `Welcome back, ${currentMember?.displayName ?? "Builder"}`
                    }
                  />
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {nextDeadline ? (
                    <>
                      {nextHackathon?.name ?? "Scheduled Milestone"} ·{" "}
                      <span className="font-mono text-zinc-700 dark:text-zinc-300">
                        {nextDeadline.isAllDay
                          ? formatDateOnly(nextDeadline.dateOnly)
                          : `${formatISTDateTime(nextDeadline.dueAt)} IST`}
                      </span>
                    </>
                  ) : (
                    "Track hackathons, deadlines, team meetings, and R&D research in real time."
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {nextDeadline ? (
                  <>
                    <TactileStampButton
                      stamped={nextDeadline.status === "completed"}
                      label="Mark Done"
                      stampedLabel="Done"
                      onStamp={() =>
                        updateMilestoneStatus(nextDeadline.id, "completed")
                      }
                    />
                    {nextHackathon && (
                      <Link href={`/hackathons/${nextHackathon.id}`}>
                        <Button size="sm" variant="primary">
                          Open Hackathon
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link href="/meetings">
                      <Button size="sm" variant="secondary">
                        <Video className="h-3.5 w-3.5 text-[#5BB5C0]" />
                        Schedule Meet
                      </Button>
                    </Link>
                    <Link href="/research">
                      <Button size="sm" variant="secondary">
                        <BookOpen className="h-3.5 w-3.5 text-[#5BB5C0]" />
                        Log Research
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </HudFrame>

        {/* 3D Tilt KPI Bento Strip */}
        <StaggerGrid className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StaggerItem>
            <Link href="/hackathons" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Active Hackathons
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={activeHackathons.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
                  />
                  <Trophy className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>

          <StaggerItem>
            <Link href="/calendar" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Upcoming Deadlines
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={pendingMilestones.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
                  />
                  <CalendarClock className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>

          <StaggerItem>
            <Link href="/tasks" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Open Tasks
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={openTasks.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
                  />
                  <Clock className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>

          <StaggerItem>
            <Link href="/research" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Research & Meets
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={research.length + upcomingMeetings.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
                  />
                  <BookOpen className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>
        </StaggerGrid>

        {/* Main 2-Column Bento Grid */}
        <ScrollReveal>
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Approaching Milestones */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Approaching Milestones
                </h3>
                <Link
                  href="/calendar"
                  className="text-xs text-sky-600 dark:text-[#5BB5C0] hover:underline"
                >
                  Open Calendar →
                </Link>
              </div>
              <Card className="divide-y divide-zinc-100 dark:divide-[#162226]">
                {pendingMilestones.slice(0, 5).map((ms) => {
                  const hack = hackathons.find((h) => h.id === ms.hackathonId);
                  const owner = members.find((m) => m.id === ms.assignedMemberId);
                  const urgent =
                    ms.daysRemaining !== null && ms.daysRemaining <= 2;
                  return (
                    <div
                      key={ms.id}
                      className="flex items-center justify-between gap-3 p-3.5 hover:bg-zinc-50 dark:hover:bg-[#0D1417] transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              updateMilestoneStatus(ms.id, "completed")
                            }
                            title="Complete milestone"
                            className="h-4 w-4 shrink-0 rounded-full border border-zinc-300 dark:border-[#2C4750] hover:border-emerald-400 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                          />
                          <Link
                            href={`/hackathons/${ms.hackathonId}`}
                            className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:text-sky-600 dark:hover:text-[#8CD2DC] transition-colors"
                          >
                            {ms.title}
                          </Link>
                        </div>
                        <p className="pl-6 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {hack?.name ?? "Scheduled"}
                          {owner ? ` · ${owner.displayName}` : ""}
                        </p>
                      </div>
                      <Badge tone={urgent ? "amber" : "neutral"}>
                        {formatCountdownLabel(ms.daysRemaining)}
                      </Badge>
                    </div>
                  );
                })}
                {pendingMilestones.length === 0 && (
                  <p className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    No pending milestones. Create a hackathon or team deadline to track it here.
                  </p>
                )}
              </Card>
            </div>

            {/* Active Tasks */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Active Tasks
                </h3>
                <Link
                  href="/tasks"
                  className="text-xs text-sky-600 dark:text-[#5BB5C0] hover:underline"
                >
                  Kanban Board →
                </Link>
              </div>
              <Card className="divide-y divide-zinc-100 dark:divide-[#162226]">
                {openTasks.slice(0, 5).map((task) => {
                  const assignee = members.find((m) => m.id === task.assignedTo);
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 p-3.5 hover:bg-zinc-50 dark:hover:bg-[#0D1417] transition-colors"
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
                {openTasks.length === 0 && (
                  <p className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    No open tasks right now.
                  </p>
                )}
              </Card>
            </div>
          </div>
        </ScrollReveal>

        {/* Active Hackathons Pipeline */}
        {activeHackathons.length > 0 && (
          <ScrollReveal delay={0.06}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Active Hackathons
                </h3>
                <Link
                  href="/hackathons"
                  className="text-xs text-sky-600 dark:text-[#5BB5C0] hover:underline"
                >
                  View All →
                </Link>
              </div>
              <StaggerGrid className="grid gap-3 md:grid-cols-3">
                {activeHackathons.map((hack) => (
                  <StaggerItem key={hack.id}>
                    <Link href={`/hackathons/${hack.id}`} className="block h-full">
                      <TiltCard className="p-4">
                        <div className="flex h-full flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                                {hack.name}
                              </h4>
                              <span className="rounded border border-zinc-200 dark:border-[#1E333A] px-1.5 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:text-zinc-400">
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
                        </div>
                      </TiltCard>
                    </Link>
                  </StaggerItem>
                ))}
              </StaggerGrid>
            </div>
          </ScrollReveal>
        )}
      </div>
    </AppShell>
  );
}
