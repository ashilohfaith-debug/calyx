"use client";

import React, { Suspense, use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HudFrame } from "@/components/motion/HudFrame";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { TactileStampButton } from "@/components/motion/TactileStamp";
import { Badge, getPriorityTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import {
  APP_TIMEZONE,
  formatCountdownLabel,
  formatDateOnly,
  formatISTDateTime,
  getDaysRemainingIST,
  getTodayISTDateOnly,
} from "@/lib/dates/ist";
import { playClick } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import type {
  ApplicationStatus,
  LifecycleStatus,
  Milestone,
} from "@/types/calyx";

const LIFECYCLE_OPTIONS: LifecycleStatus[] = [
  "Interested",
  "Evaluating",
  "Applied",
  "Registered",
  "In Progress",
  "Completed",
  "Withdrawn",
];

const APPLICATION_OPTIONS: ApplicationStatus[] = [
  "Not Started",
  "Preparing Application",
  "Submitted",
  "Under Review",
  "Shortlisted",
  "Rejected",
  "Accepted",
];

const CONTROL_CLASS =
  "h-9 w-full rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] px-3 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#050809] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/75 dark:focus:border-[#5BB5C0] [color-scheme:light] dark:[color-scheme:dark]";

function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function isoToISTDateAndTime(iso?: string): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return { date: "", time: "" };
  const date = getTodayISTDateOnly(parsed);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(parsed);
  const hh = parts.find((p) => p.type === "hour")?.value ?? "18";
  const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
  return { date, time: `${hh === "24" ? "00" : hh}:${mm}` };
}

function istDateTimeToISO(dateOnly: string, timeIST: string): string | null {
  if (!dateOnly || !timeIST) return null;
  const parsed = new Date(`${dateOnly}T${timeIST}:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function getMilestoneBadgeTone(
  status: Milestone["status"],
  days: number | null
): "emerald" | "neutral" | "rose" | "amber" | "sky" {
  if (status === "completed") return "emerald";
  if (status === "cancelled") return "neutral";
  if (days !== null && days < 0) return "rose";
  if (days === 0) return "amber";
  return "sky";
}

export default function HackathonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F8F9] dark:bg-[#050809]" />
      }
    >
      <HackathonDetailContent params={params} />
    </Suspense>
  );
}

function HackathonDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const {
    hackathons,
    milestones,
    tasks,
    members,
    nowMs,
    updateHackathonStatuses,
    deleteHackathon,
    addMilestone,
    updateMilestone,
    deleteMilestone,
    updateMilestoneStatus,
  } = useCalyx();

  const hackathon = hackathons.find((h) => h.id === id);
  const [msModalOpen, setMsModalOpen] = useState(false);
  const [editingMsId, setEditingMsId] = useState<string | null>(null);
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msIsAllDay, setMsIsAllDay] = useState(true);
  const [msDate, setMsDate] = useState("");
  const [msTime, setMsTime] = useState("18:00");
  const [msAssignee, setMsAssignee] = useState("");
  const [msFormError, setMsFormError] = useState<string | null>(null);
  const [confirmDeleteHackathon, setConfirmDeleteHackathon] = useState(false);
  const [deleteMsTarget, setDeleteMsTarget] = useState<Milestone | null>(null);

  const hackMilestones = useMemo(() => {
    if (!hackathon) return [];
    const list = milestones
      .filter((m) => m.hackathonId === hackathon.id)
      .map((ms) => {
        const effectiveDate =
          ms.isAllDay && ms.dateOnly
            ? ms.dateOnly
            : ms.dueAt
            ? getTodayISTDateOnly(new Date(ms.dueAt))
            : ms.dateOnly ?? "";
        const days = effectiveDate
          ? getDaysRemainingIST({
              isAllDay: ms.isAllDay,
              dateOnly: effectiveDate,
              dueAt: ms.dueAt,
              nowMs,
            })
          : null;
        return {
          ms,
          effectiveDate,
          days,
          isOverdue: ms.status === "pending" && days !== null && days < 0,
        };
      });

    const statusRank = (ms: Milestone, isOverdue: boolean) => {
      if (isOverdue) return 0;
      if (ms.status === "pending") return 1;
      if (ms.status === "completed") return 2;
      return 3;
    };

    list.sort((a, b) => {
      const ra = statusRank(a.ms, a.isOverdue);
      const rb = statusRank(b.ms, b.isOverdue);
      if (ra !== rb) return ra - rb;
      if (!a.effectiveDate && !b.effectiveDate) return 0;
      if (!a.effectiveDate) return 1;
      if (!b.effectiveDate) return -1;
      return a.effectiveDate.localeCompare(b.effectiveDate);
    });

    return list;
  }, [hackathon, milestones, nowMs]);

  const milestoneStats = useMemo(() => {
    let active = 0;
    let completed = 0;
    let overdue = 0;
    for (const item of hackMilestones) {
      if (item.ms.status === "cancelled") continue;
      active += 1;
      if (item.ms.status === "completed") completed += 1;
      if (item.isOverdue) overdue += 1;
    }
    const pct = active > 0 ? Math.round((completed / active) * 100) : 0;
    return { active, completed, overdue, pct };
  }, [hackMilestones]);

  if (!hackathon) {
    const isTeamId = id.startsWith("team-");
    return (
      <AppShell title={isTeamId ? "Team Deadline" : "Hackathon Not Found"}>
        <Card className="p-8 text-center">
          <p className="text-sm text-[#526270] dark:text-[#8FA3AD]">
            {isTeamId
              ? "Team deadlines are managed on the Team page."
              : "This hackathon could not be found."}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {isTeamId && (
              <Link href="/team">
                <Button variant="primary" size="sm">
                  Go to Team
                </Button>
              </Link>
            )}
            <Link href="/hackathons">
              <Button variant="secondary" size="sm">
                Back to Hackathons
              </Button>
            </Link>
          </div>
        </Card>
      </AppShell>
    );
  }

  const hackTasks = tasks.filter((t) => t.hackathonId === hackathon.id);
  const safeWebsiteUrl = getSafeExternalUrl(hackathon.websiteUrl);

  const resetMsForm = () => {
    setEditingMsId(null);
    setMsTitle("");
    setMsDesc("");
    setMsIsAllDay(true);
    setMsDate("");
    setMsTime("18:00");
    setMsAssignee("");
    setMsFormError(null);
  };

  const openAddMilestone = () => {
    resetMsForm();
    setMsModalOpen(true);
  };

  const openEditMilestone = (ms: Milestone) => {
    setMsFormError(null);
    setEditingMsId(ms.id);
    setMsTitle(ms.title);
    setMsDesc(ms.description);
    setMsAssignee(ms.assignedMemberId ?? "");
    if (!ms.isAllDay && ms.dueAt) {
      const { date, time } = isoToISTDateAndTime(ms.dueAt);
      setMsIsAllDay(false);
      setMsDate(date || ms.dateOnly || "");
      setMsTime(time || "18:00");
    } else {
      setMsIsAllDay(true);
      setMsDate(ms.dateOnly ?? "");
      setMsTime("18:00");
    }
    setMsModalOpen(true);
  };

  const handleSaveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = msTitle.trim();
    if (!trimmedTitle) {
      setMsFormError("Please enter a milestone title.");
      return;
    }
    if (!msDate) {
      setMsFormError("Please select a date (IST).");
      return;
    }

    let dueAt: string | undefined;
    if (!msIsAllDay) {
      if (!msTime) {
        setMsFormError("Please select a time (IST) for timed milestones.");
        return;
      }
      const iso = istDateTimeToISO(msDate, msTime);
      if (!iso) {
        setMsFormError("Invalid date or time combination.");
        return;
      }
      dueAt = iso;
    }

    setMsFormError(null);
    playClick();

    if (editingMsId) {
      updateMilestone(editingMsId, {
        title: trimmedTitle,
        description: msDesc.trim(),
        isAllDay: msIsAllDay,
        dateOnly: msDate,
        dueAt: msIsAllDay ? "" : dueAt,
        assignedMemberId: msAssignee || "",
      });
    } else {
      addMilestone({
        hackathonId: hackathon.id,
        title: trimmedTitle,
        description: msDesc.trim(),
        isAllDay: msIsAllDay,
        dateOnly: msDate,
        ...(dueAt ? { dueAt } : {}),
        status: "pending",
        assignedMemberId: msAssignee || undefined,
        reminderOffsets: [7, 3, 1, 0],
      });
    }

    resetMsForm();
    setMsModalOpen(false);
  };

  const handleDeleteHackathon = () => {
    deleteHackathon(hackathon.id);
    setConfirmDeleteHackathon(false);
    router.push("/hackathons");
  };

  const handleConfirmDeleteMilestone = () => {
    if (!deleteMsTarget) return;
    deleteMilestone(deleteMsTarget.id);
    setDeleteMsTarget(null);
  };

  return (
    <AppShell
      title={hackathon.name}
      subtitle={`${hackathon.organizer} · ${hackathon.mode.toUpperCase()}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/hackathons">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              All
            </Button>
          </Link>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmDeleteHackathon(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
          <Button variant="primary" size="sm" onClick={openAddMilestone}>
            <Plus className="h-3.5 w-3.5" />
            Add Milestone
          </Button>
        </div>
      }
    >
      <div className="space-y-6 pt-2">
        {/* Status Controls & Metadata */}
        <div className="grid gap-5 lg:grid-cols-3">
          <HudFrame
            label="COMPETITION SPEC"
            className="min-w-0 lg:col-span-2 p-5 space-y-4"
          >
            <p className="break-words text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
              {hackathon.description}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-3 border-t border-[#DCE3E7] dark:border-[#182A30] text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Event Window
                </p>
                <p className="mt-1 font-mono text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Calendar className="h-3 w-3 shrink-0 text-[#0E7490] dark:text-[#5BB5C0]" />
                  <span className="break-words">
                    {formatDateOnly(hackathon.eventStartAt)}
                    {hackathon.eventEndAt &&
                    hackathon.eventEndAt !== hackathon.eventStartAt
                      ? ` – ${formatDateOnly(hackathon.eventEndAt)}`
                      : ""}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Team Size
                </p>
                <p className="mt-1 text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Users className="h-3 w-3 shrink-0 text-[#0E7490] dark:text-[#5BB5C0]" />
                  {hackathon.teamSize}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Location
                </p>
                <p className="mt-1 text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 shrink-0 text-[#526270] dark:text-[#8FA3AD]" />
                  <span className="break-words">
                    {hackathon.location ?? "Remote"}
                  </span>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-3 border-t border-[#DCE3E7] dark:border-[#182A30] text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Registration Fee
                </p>
                <p className="mt-1 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  {hackathon.registrationFee || "TBD"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Reg Deadline
                </p>
                <p className="mt-1 font-mono text-[#0F172A] dark:text-[#F1F5F9]">
                  {hackathon.registrationDeadline
                    ? formatDateOnly(hackathon.registrationDeadline)
                    : "TBD"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  PPT / Deck Deadline
                </p>
                <p className="mt-1 font-mono text-[#0F172A] dark:text-[#F1F5F9]">
                  {hackathon.pptDeadline
                    ? formatDateOnly(hackathon.pptDeadline)
                    : "TBD"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DCE3E7] dark:border-[#182A30] text-xs">
              <span className="text-[#526270] dark:text-[#8FA3AD]">
                Prize:{" "}
                <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  {hackathon.prizeInfo}
                </span>
              </span>
              {safeWebsiteUrl ? (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#0E7490] hover:underline dark:text-[#5BB5C0] dark:hover:text-[#8CD2DC]"
                >
                  Official Website
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="text-[#526270]/70 dark:text-[#8FA3AD]/70">
                  No website added
                </span>
              )}
            </div>
          </HudFrame>

          {/* Separate Lifecycle vs Application Status */}
          <HudFrame label="STATUS CONTROL" className="min-w-0 p-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                Hackathon Lifecycle
              </label>
              <select
                value={hackathon.lifecycleStatus}
                onChange={(e) => {
                  playClick();
                  updateHackathonStatuses(hackathon.id, {
                    lifecycleStatus: e.target.value as LifecycleStatus,
                  });
                }}
                className={CONTROL_CLASS}
              >
                {LIFECYCLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                Application Status
              </label>
              <select
                value={hackathon.applicationStatus}
                onChange={(e) => {
                  playClick();
                  updateHackathonStatuses(hackathon.id, {
                    applicationStatus: e.target.value as ApplicationStatus,
                  });
                }}
                className={CONTROL_CLASS}
              >
                {APPLICATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {hackathon.notes && (
              <div className="border-t border-[#DCE3E7] dark:border-[#182A30] pt-3">
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Team Notes
                </p>
                <p className="mt-1 break-words text-xs text-[#526270] dark:text-[#8FA3AD]">
                  {hackathon.notes}
                </p>
              </div>
            )}
          </HudFrame>
        </div>

        {/* Custom Milestones */}
        <ScrollReveal className="space-y-3">
          <div className="flex flex-col gap-3 rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] p-4 dark:border-[#182A30] dark:bg-[#0B1114] sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Custom Milestones ({hackMilestones.length})
                </h2>
                {milestoneStats.active > 0 && (
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      milestoneStats.pct === 100
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-[#0F172A] dark:text-[#F1F5F9]"
                    }`}
                  >
                    {milestoneStats.completed}/{milestoneStats.active} completed ({milestoneStats.pct}%)
                  </span>
                )}
                {milestoneStats.overdue > 0 && (
                  <Badge tone="rose">
                    <AlertTriangle className="h-3 w-3" />
                    {milestoneStats.overdue} overdue
                  </Badge>
                )}
              </div>
              {milestoneStats.active > 0 && (
                <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-[#EEF3F5] dark:bg-[#111B1F]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${milestoneStats.pct}%` }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full rounded-full ${
                      milestoneStats.pct === 100
                        ? "bg-emerald-500 dark:bg-emerald-400"
                        : milestoneStats.overdue > 0
                        ? "bg-rose-500 dark:bg-rose-400"
                        : "bg-[#0E7490] dark:bg-[#5BB5C0]"
                    }`}
                  />
                </div>
              )}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={openAddMilestone}
              className="self-start sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              New Milestone
            </Button>
          </div>

          <Card className="divide-y divide-[#DCE3E7] overflow-hidden dark:divide-[#182A30]">
            {hackMilestones.map(({ ms, days, isOverdue }) => {
              const owner = members.find((m) => m.id === ms.assignedMemberId);
              return (
                <div
                  key={ms.id}
                  className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                    isOverdue
                      ? "border-l-2 border-l-rose-500 bg-rose-50/40 dark:border-l-rose-400 dark:bg-rose-500/[0.06]"
                      : ""
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`break-words text-xs font-medium ${
                          ms.status !== "pending"
                            ? "line-through text-[#526270]/70 dark:text-[#8FA3AD]/70"
                            : "text-[#0F172A] dark:text-[#F1F5F9]"
                        }`}
                      >
                        {ms.title}
                      </span>
                      <Badge tone={getMilestoneBadgeTone(ms.status, days)}>
                        {isOverdue && <AlertTriangle className="h-3 w-3" />}
                        {ms.status === "pending"
                          ? formatCountdownLabel(days)
                          : ms.status}
                      </Badge>
                      {!ms.isAllDay && ms.dueAt && (
                        <span className="rounded border border-[#DCE3E7] bg-[#EEF3F5] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]">
                          Timed
                        </span>
                      )}
                    </div>
                    {ms.description && (
                      <p className="break-words text-xs text-[#526270] dark:text-[#8FA3AD]">
                        {ms.description}
                      </p>
                    )}
                    <p className="font-mono text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                      {!ms.isAllDay && ms.dueAt
                        ? `${formatISTDateTime(ms.dueAt)} IST`
                        : formatDateOnly(ms.dateOnly)}
                      {owner ? ` · Owner: ${owner.displayName}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {ms.status !== "cancelled" && (
                      <TactileStampButton
                        stamped={ms.status === "completed"}
                        label="Complete"
                        stampedLabel="Completed"
                        onStamp={() =>
                          updateMilestoneStatus(
                            ms.id,
                            ms.status === "completed" ? "pending" : "completed"
                          )
                        }
                      />
                    )}
                    {ms.status === "pending" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => updateMilestoneStatus(ms.id, "cancelled")}
                      >
                        <XCircle className="h-3.5 w-3.5 text-[#526270] dark:text-[#8FA3AD]" />
                        Cancel
                      </Button>
                    )}
                    {ms.status === "cancelled" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => updateMilestoneStatus(ms.id, "pending")}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Edit milestone ${ms.title}`}
                      title="Edit milestone"
                      onClick={() => openEditMilestone(ms)}
                      className="px-2"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      aria-label={`Delete milestone ${ms.title}`}
                      title="Delete milestone"
                      onClick={() => setDeleteMsTarget(ms)}
                      className="px-2"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
            {hackMilestones.length === 0 && (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                  No milestones yet. Add registration, submission, or demo rounds.
                </p>
                <Button variant="secondary" size="sm" onClick={openAddMilestone}>
                  <Plus className="h-3.5 w-3.5" />
                  Add First Milestone
                </Button>
              </div>
            )}
          </Card>
        </ScrollReveal>

        {/* Linked Tasks */}
        <ScrollReveal delay={0.05} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
              Linked Tasks ({hackTasks.length})
            </h2>
            <Link
              href="/tasks"
              className="shrink-0 text-xs text-[#0E7490] hover:underline dark:text-[#5BB5C0] dark:hover:text-[#8CD2DC]"
            >
              Manage in Kanban →
            </Link>
          </div>
          <Card className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]">
            {hackTasks.map((task) => {
              const assignee = members.find((m) => m.id === task.assignedTo);
              return (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      {task.title}
                    </p>
                    <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                      {assignee?.displayName ?? "Unassigned"} · {task.status}
                    </p>
                  </div>
                  <Badge tone={getPriorityTone(task.priority)}>
                    {task.priority}
                  </Badge>
                </div>
              );
            })}
            {hackTasks.length === 0 && (
              <p className="p-6 text-center text-xs text-[#526270] dark:text-[#8FA3AD]">
                No tasks linked to this hackathon yet.
              </p>
            )}
          </Card>
        </ScrollReveal>
      </div>

      {/* Add / Edit Milestone Modal */}
      <Modal
        open={msModalOpen}
        onClose={() => {
          setMsModalOpen(false);
          resetMsForm();
        }}
        title={editingMsId ? "Edit Milestone" : "New Custom Milestone"}
        subtitle={
          editingMsId
            ? `Update deadline details for ${hackathon.name}.`
            : `Add a deadline or round to ${hackathon.name}.`
        }
      >
        <form onSubmit={handleSaveMilestone} className="space-y-3.5">
          {msFormError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300"
            >
              {msFormError}
            </p>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Milestone Title *
            </label>
            <input
              required
              value={msTitle}
              onChange={(e) => {
                setMsTitle(e.target.value);
                if (msFormError) setMsFormError(null);
              }}
              placeholder="e.g. Round 2 Prototype Submission"
              className={CONTROL_CLASS}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#DCE3E7] bg-[#F6F8F9] px-3 py-2 dark:border-[#182A30] dark:bg-[#050809]">
            <span className="text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Schedule Type
            </span>
            <div className="inline-flex rounded-md border border-[#DCE3E7] bg-[#FFFFFF] p-0.5 dark:border-[#182A30] dark:bg-[#111B1F]">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setMsIsAllDay(true);
                  if (msFormError) setMsFormError(null);
                }}
                className={`rounded px-2.5 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  msIsAllDay
                    ? "bg-[#0E7490] text-white dark:bg-[#134E5E] dark:text-[#F1F5F9]"
                    : "text-[#526270] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9]"
                }`}
              >
                All-day
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setMsIsAllDay(false);
                  if (!msTime) setMsTime("18:00");
                  if (msFormError) setMsFormError(null);
                }}
                className={`rounded px-2.5 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  !msIsAllDay
                    ? "bg-[#0E7490] text-white dark:bg-[#134E5E] dark:text-[#F1F5F9]"
                    : "text-[#526270] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9]"
                }`}
              >
                Timed (IST)
              </button>
            </div>
          </div>

          <div
            className={`grid gap-3 ${
              msIsAllDay ? "sm:grid-cols-2" : "sm:grid-cols-3"
            }`}
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Date (IST) *
              </label>
              <input
                required
                type="date"
                value={msDate}
                onChange={(e) => {
                  setMsDate(e.target.value);
                  if (msFormError) setMsFormError(null);
                }}
                className={`${CONTROL_CLASS} font-mono`}
              />
            </div>
            {!msIsAllDay && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  Time (IST) *
                </label>
                <input
                  required
                  type="time"
                  value={msTime}
                  onChange={(e) => {
                    setMsTime(e.target.value);
                    if (msFormError) setMsFormError(null);
                  }}
                  className={`${CONTROL_CLASS} font-mono`}
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Assigned Member
              </label>
              <select
                value={msAssignee}
                onChange={(e) => setMsAssignee(e.target.value)}
                className={`${CONTROL_CLASS} px-2.5`}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Description
            </label>
            <textarea
              rows={2}
              value={msDesc}
              onChange={(e) => setMsDesc(e.target.value)}
              placeholder="Deliverables or submission instructions..."
              className="w-full rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] p-2.5 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#050809] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/75 dark:focus:border-[#5BB5C0]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setMsModalOpen(false);
                resetMsForm();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingMsId ? "Save Changes" : "Add Milestone"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Milestone Confirmation Modal */}
      <Modal
        open={Boolean(deleteMsTarget)}
        onClose={() => setDeleteMsTarget(null)}
        title="Delete Milestone"
        subtitle={deleteMsTarget?.title}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
            Remove this milestone from {hackathon.name}? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              autoFocus
              onClick={() => setDeleteMsTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleConfirmDeleteMilestone}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Hackathon Confirmation Modal */}
      <Modal
        open={confirmDeleteHackathon}
        onClose={() => setConfirmDeleteHackathon(false)}
        title="Delete Hackathon"
        subtitle={hackathon.name}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
            {hackMilestones.length > 0
              ? `Delete this hackathon and its ${hackMilestones.length} custom milestone${hackMilestones.length === 1 ? "" : "s"}? You will be redirected back to the hackathons list.`
              : "Delete this hackathon? You will be redirected back to the hackathons list."}
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              autoFocus
              onClick={() => setConfirmDeleteHackathon(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleDeleteHackathon}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Hackathon
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
