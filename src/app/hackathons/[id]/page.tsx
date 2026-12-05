"use client";

import React, { Suspense, use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Plus,
  RotateCcw,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, getPriorityTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import {
  formatCountdownLabel,
  formatDateOnly,
  formatISTDateTime,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";
import type { ApplicationStatus, LifecycleStatus } from "@/types/calyx";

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

export default function HackathonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white dark:bg-[#0A0E10]" />}>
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
  const {
    hackathons,
    milestones,
    tasks,
    members,
    nowMs,
    updateHackathonStatuses,
    addMilestone,
    updateMilestoneStatus,
  } = useCalyx();

  const hackathon = hackathons.find((h) => h.id === id);
  const [msModalOpen, setMsModalOpen] = useState(false);
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msDate, setMsDate] = useState("");
  const [msAssignee, setMsAssignee] = useState("");

  if (!hackathon) {
    return (
      <AppShell title="Hackathon Not Found">
        <Card className="p-8 text-center">
          <p className="text-sm text-zinc-700 dark:text-zinc-300">This hackathon could not be found.</p>
          <Link href="/hackathons" className="mt-4 inline-block">
            <Button variant="secondary" size="sm">
              Back to Hackathons
            </Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const hackMilestones = milestones.filter((m) => m.hackathonId === hackathon.id);
  const hackTasks = tasks.filter((t) => t.hackathonId === hackathon.id);

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim() || !msDate) return;
    addMilestone({
      hackathonId: hackathon.id,
      title: msTitle.trim(),
      description: msDesc.trim(),
      isAllDay: true,
      dateOnly: msDate,
      status: "pending",
      assignedMemberId: msAssignee || undefined,
      reminderOffsets: [7, 3, 1, 0],
    });
    setMsTitle("");
    setMsDesc("");
    setMsDate("");
    setMsAssignee("");
    setMsModalOpen(false);
  };

  return (
    <AppShell
      title={hackathon.name}
      subtitle={`${hackathon.organizer} · ${hackathon.mode.toUpperCase()}`}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/hackathons">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              All
            </Button>
          </Link>
          <Button variant="primary" size="sm" onClick={() => setMsModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Milestone
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Status Controls & Metadata */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2 p-5 space-y-4">
            <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              {hackathon.description}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-2 border-t border-zinc-200 dark:border-[#162226] text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Event Window
                </p>
                <p className="mt-1 font-mono text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <Calendar className="h-3 w-3 text-sky-600 dark:text-[#5BB5C0]" />
                  {formatDateOnly(hackathon.eventStartAt)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Team Size
                </p>
                <p className="mt-1 text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <Users className="h-3 w-3 text-sky-600 dark:text-[#5BB5C0]" />
                  {hackathon.teamSize}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Location
                </p>
                <p className="mt-1 text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                  {hackathon.location ?? "Remote"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-[#162226] text-xs">
              <span className="text-zinc-500 dark:text-zinc-400">
                Prize: <span className="text-zinc-800 dark:text-zinc-200">{hackathon.prizeInfo}</span>
              </span>
              <a
                href={hackathon.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sky-600 dark:text-[#5BB5C0] hover:text-sky-600 dark:text-[#8CD2DC]"
              >
                Official Website
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </Card>

          {/* Separate Lifecycle vs Application Status */}
          <Card className="p-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Hackathon Lifecycle
              </label>
              <select
                value={hackathon.lifecycleStatus}
                onChange={(e) =>
                  updateHackathonStatuses(hackathon.id, {
                    lifecycleStatus: e.target.value as LifecycleStatus,
                  })
                }
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              >
                {LIFECYCLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Application Status
              </label>
              <select
                value={hackathon.applicationStatus}
                onChange={(e) =>
                  updateHackathonStatuses(hackathon.id, {
                    applicationStatus: e.target.value as ApplicationStatus,
                  })
                }
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              >
                {APPLICATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {hackathon.notes && (
              <div className="border-t border-zinc-200 dark:border-[#162226] pt-3">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Team Notes
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{hackathon.notes}</p>
              </div>
            )}
          </Card>
        </div>

        {/* Custom Milestones */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Custom Milestones ({hackMilestones.length})
            </h2>
            <Button variant="secondary" size="sm" onClick={() => setMsModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              New Milestone
            </Button>
          </div>
          <Card className="divide-y divide-white/[0.06]">
            {hackMilestones.map((ms) => {
              const days = getDaysRemainingIST({
                isAllDay: ms.isAllDay,
                dateOnly: ms.dateOnly,
                dueAt: ms.dueAt,
                nowMs,
              });
              const owner = members.find((m) => m.id === ms.assignedMemberId);
              return (
                <div
                  key={ms.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-medium ${
                          ms.status === "completed"
                            ? "line-through text-zinc-500 dark:text-zinc-400"
                            : ms.status === "cancelled"
                            ? "line-through text-zinc-600"
                            : "text-zinc-900 dark:text-zinc-100"
                        }`}
                      >
                        {ms.title}
                      </span>
                      <Badge
                        tone={
                          ms.status === "completed"
                            ? "emerald"
                            : ms.status === "cancelled"
                            ? "rose"
                            : "amber"
                        }
                      >
                        {ms.status === "pending"
                          ? formatCountdownLabel(days)
                          : ms.status}
                      </Badge>
                    </div>
                    {ms.description && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{ms.description}</p>
                    )}
                    <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {ms.isAllDay
                        ? formatDateOnly(ms.dateOnly)
                        : `${formatISTDateTime(ms.dueAt)} IST`}
                      {owner ? ` · Owner: ${owner.displayName}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {ms.status === "pending" ? (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => updateMilestoneStatus(ms.id, "completed")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          Complete
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => updateMilestoneStatus(ms.id, "cancelled")}
                        >
                          <XCircle className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => updateMilestoneStatus(ms.id, "pending")}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
            {hackMilestones.length === 0 && (
              <p className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No milestones yet. Add registration, submission, or demo rounds.
              </p>
            )}
          </Card>
        </div>

        {/* Linked Tasks */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Linked Tasks ({hackTasks.length})
            </h2>
            <Link href="/tasks" className="text-xs text-sky-600 dark:text-[#5BB5C0] hover:text-sky-600 dark:text-[#8CD2DC]">
              Manage in Kanban →
            </Link>
          </div>
          <Card className="divide-y divide-white/[0.06]">
            {hackTasks.map((task) => {
              const assignee = members.find((m) => m.id === task.assignedTo);
              return (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div>
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">{task.title}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {assignee?.displayName ?? "Unassigned"} · {task.status}
                    </p>
                  </div>
                  <Badge tone={getPriorityTone(task.priority)}>{task.priority}</Badge>
                </div>
              );
            })}
            {hackTasks.length === 0 && (
              <p className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No tasks linked to this hackathon yet.
              </p>
            )}
          </Card>
        </div>
      </div>

      {/* Add Milestone Modal */}
      <Modal
        open={msModalOpen}
        onClose={() => setMsModalOpen(false)}
        title="New Custom Milestone"
        subtitle={`Add a deadline or round to ${hackathon.name}.`}
      >
        <form onSubmit={handleAddMilestone} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              Milestone Title *
            </label>
            <input
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="e.g. Round 2 Prototype Submission"
              className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Date (IST) *
              </label>
              <input
                required
                type="date"
                value={msDate}
                onChange={(e) => setMsDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Assigned Member
              </label>
              <select
                value={msAssignee}
                onChange={(e) => setMsAssignee(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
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
            <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              Description
            </label>
            <textarea
              rows={2}
              value={msDesc}
              onChange={(e) => setMsDesc(e.target.value)}
              placeholder="Deliverables or submission instructions..."
              className="w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] p-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setMsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Milestone
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
