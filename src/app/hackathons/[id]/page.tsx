"use client";

import React, { Suspense, use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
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
  formatCountdownLabel,
  formatDateOnly,
  formatISTDateTime,
  getDaysRemainingIST,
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

export default function HackathonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F8F9] dark:bg-[#050809]" />}>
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
  const [msDate, setMsDate] = useState("");
  const [msAssignee, setMsAssignee] = useState("");
  const [confirmDeleteHackathon, setConfirmDeleteHackathon] = useState(false);

  if (!hackathon) {
    return (
      <AppShell title="Hackathon Not Found">
        <Card className="p-8 text-center">
          <p className="text-sm text-[#526270] dark:text-[#8FA3AD]">
            This hackathon could not be found.
          </p>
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

  const resetMsForm = () => {
    setEditingMsId(null);
    setMsTitle("");
    setMsDesc("");
    setMsDate("");
    setMsAssignee("");
  };

  const openAddMilestone = () => {
    playClick();
    resetMsForm();
    setMsModalOpen(true);
  };

  const openEditMilestone = (ms: Milestone) => {
    playClick();
    setEditingMsId(ms.id);
    setMsTitle(ms.title);
    setMsDesc(ms.description);
    setMsDate(ms.dateOnly ?? "");
    setMsAssignee(ms.assignedMemberId ?? "");
    setMsModalOpen(true);
  };

  const handleSaveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim() || !msDate) return;
    playClick();

    if (editingMsId) {
      updateMilestone(editingMsId, {
        title: msTitle.trim(),
        description: msDesc.trim(),
        isAllDay: true,
        dateOnly: msDate,
        assignedMemberId: msAssignee || undefined,
      });
    } else {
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
    }

    resetMsForm();
    setMsModalOpen(false);
  };

  const handleDeleteHackathon = () => {
    playClick();
    deleteHackathon(hackathon.id);
    setConfirmDeleteHackathon(false);
    router.push("/hackathons");
  };

  return (
    <AppShell
      title={hackathon.name}
      subtitle={`${hackathon.organizer} · ${hackathon.mode.toUpperCase()}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/hackathons">
            <Button variant="ghost" size="sm" onClick={() => playClick()}>
              <ArrowLeft className="h-3.5 w-3.5" />
              All
            </Button>
          </Link>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              playClick();
              setConfirmDeleteHackathon(true);
            }}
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
          <HudFrame label="COMPETITION SPEC" className="lg:col-span-2 p-5 space-y-4">
            <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
              {hackathon.description}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-3 border-t border-[#DCE3E7] dark:border-[#182A30] text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Event Window
                </p>
                <p className="mt-1 font-mono text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Calendar className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                  {formatDateOnly(hackathon.eventStartAt)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Team Size
                </p>
                <p className="mt-1 text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Users className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                  {hackathon.teamSize}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Location
                </p>
                <p className="mt-1 text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 text-[#526270] dark:text-[#8FA3AD]" />
                  {hackathon.location ?? "Remote"}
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
              <a
                href={hackathon.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#0E7490] hover:underline dark:text-[#5BB5C0] dark:hover:text-[#8CD2DC]"
              >
                Official Website
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </HudFrame>

          {/* Separate Lifecycle vs Application Status */}
          <HudFrame label="STATUS CONTROL" className="p-5 space-y-4">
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
                <p className="mt-1 text-xs text-[#526270] dark:text-[#8FA3AD]">
                  {hackathon.notes}
                </p>
              </div>
            )}
          </HudFrame>
        </div>

        {/* Custom Milestones */}
        <ScrollReveal className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
              Custom Milestones ({hackMilestones.length})
            </h2>
            <Button variant="secondary" size="sm" onClick={openAddMilestone}>
              <Plus className="h-3.5 w-3.5" />
              New Milestone
            </Button>
          </div>
          <Card className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]">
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-medium ${
                          ms.status === "completed"
                            ? "line-through text-[#526270]/70 dark:text-[#8FA3AD]/70"
                            : ms.status === "cancelled"
                            ? "line-through text-[#526270]/70 dark:text-[#8FA3AD]/70"
                            : "text-[#0F172A] dark:text-[#F1F5F9]"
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
                      <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                        {ms.description}
                      </p>
                    )}
                    <p className="font-mono text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                      {ms.isAllDay
                        ? formatDateOnly(ms.dateOnly)
                        : `${formatISTDateTime(ms.dueAt)} IST`}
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
                        onClick={() => {
                          playClick();
                          updateMilestoneStatus(ms.id, "cancelled");
                        }}
                      >
                        <XCircle className="h-3.5 w-3.5 text-[#526270] dark:text-[#8FA3AD]" />
                        Cancel
                      </Button>
                    )}
                    {ms.status === "cancelled" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          playClick();
                          updateMilestoneStatus(ms.id, "pending");
                        }}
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
                      onClick={() => {
                        playClick();
                        deleteMilestone(ms.id);
                      }}
                      className="px-2"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
            {hackMilestones.length === 0 && (
              <p className="p-6 text-center text-xs text-[#526270] dark:text-[#8FA3AD]">
                No milestones yet. Add registration, submission, or demo rounds.
              </p>
            )}
          </Card>
        </ScrollReveal>

        {/* Linked Tasks */}
        <ScrollReveal delay={0.05} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
              Linked Tasks ({hackTasks.length})
            </h2>
            <Link
              href="/tasks"
              className="text-xs text-[#0E7490] hover:underline dark:text-[#5BB5C0] dark:hover:text-[#8CD2DC]"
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
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div>
                    <p className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Milestone Title *
            </label>
            <input
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="e.g. Round 2 Prototype Submission"
              className={CONTROL_CLASS}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Date (IST) *
              </label>
              <input
                required
                type="date"
                value={msDate}
                onChange={(e) => setMsDate(e.target.value)}
                className={`${CONTROL_CLASS} font-mono`}
              />
            </div>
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
            Delete this hackathon and all its custom milestones? You will be redirected back to the hackathons list.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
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
