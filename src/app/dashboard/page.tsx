"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckSquare,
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
import { playStamp } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";

export default function DashboardPage() {
  const {
    hackathons,
    teams,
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

  const completedMilestonesCount = milestones.filter(
    (m) => m.status === "completed"
  ).length;
  const activeMilestonesTotal = pendingMilestones.length + completedMilestonesCount;
  const milestoneProgressPct =
    activeMilestonesTotal > 0
      ? Math.round((completedMilestonesCount / activeMilestonesTotal) * 100)
      : 0;

  const completedTasksCount = tasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const taskProgressPct =
    tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  const getMilestoneContext = (hackathonId: string) => {
    const hack = hackathons.find((h) => h.id === hackathonId);
    if (hack && !hackathonId.startsWith("team-")) {
      return {
        label: hack.name,
        href: `/hackathons/${hack.id}`,
        isTeamDeadline: false,
      };
    }
    const team = teams.find((t) => t.id === hackathonId);
    if (team || hackathonId.startsWith("team-")) {
      return {
        label: team?.name ?? "Team Deadline",
        href: "/calendar",
        isTeamDeadline: true,
      };
    }
    return {
      label: "Scheduled Milestone",
      href: "/calendar",
      isTeamDeadline: false,
    };
  };

  const nextDeadline = pendingMilestones[0];
  const nextContext = nextDeadline
    ? getMilestoneContext(nextDeadline.hackathonId)
    : undefined;

  const openTasks = tasks.filter((t) => t.status !== "Completed");
  const upcomingMeetings = meetings.filter((m) => m.status === "scheduled");
  const hasRealData =
    hackathons.length > 0 ||
    teams.length > 0 ||
    milestones.length > 0 ||
    tasks.length > 0 ||
    meetings.length > 0 ||
    research.length > 0;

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
            <DotPattern className="text-[#DCE3E7] dark:text-[#182A30]/70" />
            <AmbientMesh className="opacity-55 dark:opacity-70" />
            <BorderBeam duration={11} colorFrom="#5BB5C0" colorTo="#0E7490" />

            <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE3E7] bg-[#EEF3F5] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#0E7490] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#5BB5C0]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {nextDeadline
                    ? `Next up · ${formatCountdownLabel(nextDeadline.daysRemaining)}`
                    : "All clear · Ready to build"}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  <BlurText
                    text={
                      nextDeadline
                        ? nextDeadline.title
                        : `Welcome back, ${currentMember?.displayName ?? "Builder"}`
                    }
                  />
                </h2>
                <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                  {nextDeadline ? (
                    <>
                      {nextContext?.label ?? "Scheduled Milestone"} ·{" "}
                      <span className="font-mono text-[#0F172A] dark:text-[#F1F5F9]">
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
                    {nextContext && (
                      <Link href={nextContext.href}>
                        <Button size="sm" variant="primary">
                          {nextContext.isTeamDeadline
                            ? "View Calendar"
                            : nextContext.href.startsWith("/hackathons/")
                            ? "Open Hackathon"
                            : "View Calendar"}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link href="/meetings">
                      <Button size="sm" variant="secondary">
                        <Video className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                        Schedule Meet
                      </Button>
                    </Link>
                    <Link href="/research">
                      <Button size="sm" variant="secondary">
                        <BookOpen className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                        Log Research
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </HudFrame>

        {/* Quick-action Row & Real Progress Indicators */}
        {hasRealData && (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/calendar">
                <Button size="sm" variant="secondary">
                  <CalendarDays className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                  Calendar
                </Button>
              </Link>
              <Link href="/tasks">
                <Button size="sm" variant="secondary">
                  <CheckSquare className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                  Tasks
                </Button>
              </Link>
              <Link href="/meetings">
                <Button size="sm" variant="secondary">
                  <Video className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                  Meetings
                </Button>
              </Link>
              <Link href="/research">
                <Button size="sm" variant="secondary">
                  <BookOpen className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                  Research
                </Button>
              </Link>
            </div>

            {(activeMilestonesTotal > 0 || tasks.length > 0) && (
              <div className="flex flex-wrap items-center gap-4">
                {activeMilestonesTotal > 0 && (
                  <div className="min-w-[140px] space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#526270] dark:text-[#8FA3AD]">
                      <span>Milestones</span>
                      <span className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {completedMilestonesCount}/{activeMilestonesTotal} ({milestoneProgressPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3F5] dark:bg-[#111B1F]">
                      <div
                        className="h-full rounded-full bg-[#0E7490] dark:bg-[#5BB5C0] transition-all duration-300"
                        style={{ width: `${milestoneProgressPct}%` }}
                      />
                    </div>
                  </div>
                )}
                {tasks.length > 0 && (
                  <div className="min-w-[140px] space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#526270] dark:text-[#8FA3AD]">
                      <span>Tasks</span>
                      <span className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {completedTasksCount}/{tasks.length} ({taskProgressPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3F5] dark:bg-[#111B1F]">
                      <div
                        className="h-full rounded-full bg-[#0E7490] dark:bg-[#5BB5C0] transition-all duration-300"
                        style={{ width: `${taskProgressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3D Tilt KPI Bento Strip */}
        <StaggerGrid className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StaggerItem>
            <Link href="/hackathons" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                  Active Hackathons
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={activeHackathons.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <Trophy className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>

          <StaggerItem>
            <Link href="/calendar" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                  Upcoming Deadlines
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={pendingMilestones.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <CalendarClock className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>

          <StaggerItem>
            <Link href="/tasks" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                  Open Tasks
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={openTasks.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <Clock className="h-4 w-4 text-[#526270] dark:text-[#8FA3AD]" />
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>

          <StaggerItem>
            <Link href="/research" className="block h-full">
              <TiltCard className="p-4">
                <p className="text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                  Research &amp; Meets
                </p>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <NumberTicker
                    value={research.length + upcomingMeetings.length}
                    className="font-mono text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <BookOpen className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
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
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Approaching Milestones
                </h3>
                <Link
                  href="/calendar"
                  className="text-xs text-[#0E7490] dark:text-[#5BB5C0] hover:underline"
                >
                  Open Calendar →
                </Link>
              </div>
              <Card className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]">
                {pendingMilestones.slice(0, 5).map((ms) => {
                  const context = getMilestoneContext(ms.hackathonId);
                  const owner = members.find((m) => m.id === ms.assignedMemberId);
                  const urgent =
                    ms.daysRemaining !== null && ms.daysRemaining <= 2;
                  return (
                    <div
                      key={ms.id}
                      className="flex items-center justify-between gap-3 p-3.5 hover:bg-[#EEF3F5] dark:hover:bg-[#111B1F] transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              playStamp();
                              updateMilestoneStatus(ms.id, "completed");
                            }}
                            title="Complete milestone"
                            aria-label={`Mark "${ms.title}" as completed`}
                            className="h-4 w-4 shrink-0 rounded-full border border-[#DCE3E7] dark:border-[#182A30] hover:border-emerald-500 dark:hover:border-emerald-400 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                          />
                          <Link
                            href={context.href}
                            className="truncate text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0E7490] dark:hover:text-[#5BB5C0] transition-colors"
                          >
                            {ms.title}
                          </Link>
                        </div>
                        <p className="pl-6 truncate text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                          {context.label}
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
                  <p className="p-6 text-center text-xs text-[#526270] dark:text-[#8FA3AD]">
                    No pending milestones. Create a hackathon or team deadline to track it here.
                  </p>
                )}
              </Card>
            </div>

            {/* Active Tasks */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Active Tasks
                </h3>
                <Link
                  href="/tasks"
                  className="text-xs text-[#0E7490] dark:text-[#5BB5C0] hover:underline"
                >
                  Kanban Board →
                </Link>
              </div>
              <Card className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]">
                {openTasks.slice(0, 5).map((task) => {
                  const assignee = members.find((m) => m.id === task.assignedTo);
                  return (
                    <Link
                      key={task.id}
                      href="/tasks"
                      className="flex items-center justify-between gap-3 p-3.5 hover:bg-[#EEF3F5] dark:hover:bg-[#111B1F] transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                          {assignee ? assignee.displayName : "Unassigned"} ·{" "}
                          {task.status}
                        </p>
                      </div>
                      <Badge tone={getPriorityTone(task.priority)}>
                        {task.priority}
                      </Badge>
                    </Link>
                  );
                })}
                {openTasks.length === 0 && (
                  <p className="p-6 text-center text-xs text-[#526270] dark:text-[#8FA3AD]">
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
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Active Hackathons
                </h3>
                <Link
                  href="/hackathons"
                  className="text-xs text-[#0E7490] dark:text-[#5BB5C0] hover:underline"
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
                              <h4 className="text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                                {hack.name}
                              </h4>
                              <span className="rounded border border-[#DCE3E7] bg-[#F6F8F9] dark:border-[#182A30] dark:bg-[#111B1F] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#526270] dark:text-[#8FA3AD]">
                                {hack.mode}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-[#526270] dark:text-[#8FA3AD]">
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
