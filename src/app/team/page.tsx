"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  CircleDot,
  Copy,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HudFrame } from "@/components/motion/HudFrame";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  formatCountdownLabel,
  formatDateOnly,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";

function getDeadlineTone(days: number | null): "neutral" | "rose" | "amber" | "sky" {
  if (days === null) return "neutral";
  if (days < 0) return "rose";
  if (days <= 2) return "amber";
  return "sky";
}

export default function TeamPage() {
  const {
    teamName,
    teams,
    members,
    tasks,
    nowMs,
    inviteCodePreview,
    regenerateInviteCode,
  } = useCalyx();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const taskCountsByMember = useMemo(() => {
    const counts = new Map<string, { open: number; completed: number }>();
    for (const task of tasks) {
      if (!task.assignedTo) continue;
      const entry = counts.get(task.assignedTo) ?? { open: 0, completed: 0 };
      if (task.status === "Completed") {
        entry.completed += 1;
      } else {
        entry.open += 1;
      }
      counts.set(task.assignedTo, entry);
    }
    return counts;
  }, [tasks]);

  const handleCopy = () => {
    if (!inviteCodePreview) return;
    void navigator.clipboard?.writeText(inviteCodePreview);
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  };

  const handleRotate = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopied(false);
    regenerateInviteCode();
  };

  return (
    <AppShell
      title="Team Members"
      subtitle={`${members.length} active ${members.length === 1 ? "builder" : "builders"} in ${teamName}.`}
    >
      <div className="space-y-6 max-w-4xl">
        {/* Created Teams & Deadlines */}
        {teams && teams.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
              Teams &amp; Deadlines
            </h2>
            <StaggerGrid className="grid gap-3 sm:grid-cols-2">
              {teams.map((t) => {
                const daysRemaining = getDaysRemainingIST({
                  isAllDay: true,
                  dateOnly: t.deadlineDate,
                  nowMs,
                });
                const countdownTone = getDeadlineTone(daysRemaining);
                const countdownLabel = formatCountdownLabel(daysRemaining);

                return (
                  <StaggerItem key={t.id}>
                    <TiltCard className="p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Users className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0] shrink-0" />
                            <h3 className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {t.name}
                            </h3>
                          </div>
                          <Badge tone={countdownTone} className="font-mono text-[10px] shrink-0">
                            {countdownLabel}
                          </Badge>
                        </div>

                        <div className="space-y-1">
                          <p className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                            Deadline: {t.deadlineTitle}
                          </p>
                          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                            <Calendar className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                            {formatDateOnly(t.deadlineDate)}
                          </p>
                        </div>

                        {t.description && (
                          <p className="text-[11px] leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
                            {t.description}
                          </p>
                        )}
                      </div>

                      {t.members.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-2 border-t border-[#DCE3E7]/70 dark:border-[#182A30]">
                          {t.members.map((m, idx) => (
                            <Badge key={`${t.id}-member-${idx}`} tone="neutral">
                              {m}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TiltCard>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          </div>
        )}

        {/* Private Invite Card */}
        <HudFrame
          label="ACCESS GATE"
          className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
              <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Private Workspace Invite
              </h2>
            </div>
            <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
              Share this invite code with trusted teammates. Validated server-side on join.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {inviteCodePreview ? (
              <>
                <code className="rounded-lg border border-[#DCE3E7] bg-[#EEF3F5] px-3 py-1.5 font-mono text-xs font-medium tracking-wide text-[#0F172A] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#5BB5C0]">
                  {inviteCodePreview}
                </code>
                <Button size="sm" variant="secondary" onClick={handleCopy}>
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleRotate}
                  title="Rotate invite code"
                  aria-label="Rotate invite code"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <>
                <span className="rounded-lg border border-dashed border-[#DCE3E7] bg-[#F6F8F9] px-3 py-1.5 font-mono text-[11px] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F]/60 dark:text-[#8FA3AD]">
                  Not generated
                </span>
                <Button size="sm" variant="primary" onClick={handleRotate}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Generate Code
                </Button>
              </>
            )}
          </div>
        </HudFrame>

        {/* Members Grid */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
            Workspace Roster
          </h2>
          {members.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No active members yet"
              description="Members will appear here automatically once teammates sign in or join this workspace."
            />
          ) : (
            <StaggerGrid className="grid gap-3 sm:grid-cols-2">
              {members.map((m) => {
                const counts = taskCountsByMember.get(m.id) ?? {
                  open: 0,
                  completed: 0,
                };

                return (
                  <StaggerItem key={m.id}>
                    <TiltCard className="p-4 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ring-2 ring-[#FFFFFF] dark:ring-[#0B1114]"
                            style={{ backgroundColor: m.accentColor }}
                          >
                            {m.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {m.displayName}
                            </p>
                            <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                              Joined {formatDateOnly(m.joinedAt.slice(0, 10))}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge tone={m.role === "Lead" ? "sky" : "neutral"}>
                            {m.role}
                          </Badge>
                          {m.fcmEnabled && <Badge tone="emerald">Push On</Badge>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2.5 border-t border-[#DCE3E7]/70 dark:border-[#182A30]">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            counts.open > 0
                              ? "border-cyan-200 bg-cyan-50 text-[#0E7490] dark:border-[#1B4B55] dark:bg-[#0E2F36] dark:text-[#5BB5C0]"
                              : "border-[#DCE3E7] bg-[#F6F8F9] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]"
                          }`}
                        >
                          <CircleDot className="h-3 w-3" />
                          {counts.open} open
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            counts.completed > 0
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "border-[#DCE3E7] bg-[#F6F8F9] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {counts.completed} done
                        </span>
                      </div>
                    </TiltCard>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          )}
        </div>
      </div>
    </AppShell>
  );
}
