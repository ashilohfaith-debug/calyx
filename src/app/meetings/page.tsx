"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollReveal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { formatDateOnly, getTodayISTDateOnly } from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";
import type { Meeting, MeetingStatus } from "@/types/calyx";

const INPUT_CLASS =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#5BB5C0] focus:bg-white focus:outline-none dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-100 dark:placeholder:text-zinc-500";

export default function MeetingsPage() {
  const { meetings, nowMs, addMeeting, updateMeeting, deleteMeeting, addTask } =
    useCalyx();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [summaryTarget, setSummaryTarget] = useState<Meeting | null>(null);

  const [title, setTitle] = useState("");
  const [dateOnly, setDateOnly] = useState("");
  const [timeIST, setTimeIST] = useState("");
  const [meetLink, setMeetLink] = useState("");
  const [attendeesInput, setAttendeesInput] = useState("");
  const [agenda, setAgenda] = useState("");

  const [summaryText, setSummaryText] = useState("");
  const [decisionsText, setDecisionsText] = useState("");
  const [actionsInput, setActionsInput] = useState("");

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDateOnly(nowMs ? getTodayISTDateOnly(new Date(nowMs)) : "");
    setTimeIST("");
    setMeetLink("");
    setAttendeesInput("Kevin, Leela, Shiloh");
    setAgenda("");
    setModalOpen(true);
  };

  const openEdit = (m: Meeting) => {
    setEditing(m);
    setTitle(m.title);
    setDateOnly(m.dateOnly);
    setTimeIST(m.timeIST ?? "");
    setMeetLink(m.meetLink ?? "");
    setAttendeesInput(m.attendees.join(", "));
    setAgenda(m.agenda ?? "");
    setModalOpen(true);
  };

  const openSummary = (m: Meeting) => {
    setSummaryTarget(m);
    setSummaryText(m.summary ?? "");
    setDecisionsText(m.decisions ?? "");
    setActionsInput((m.actionItems ?? []).join("\n"));
  };

  const handleSaveMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dateOnly) return;
    const attendees = attendeesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (editing) {
      updateMeeting(editing.id, {
        title: title.trim(),
        dateOnly,
        timeIST: timeIST.trim() || undefined,
        meetLink: meetLink.trim() || undefined,
        attendees,
        agenda: agenda.trim() || undefined,
      });
    } else {
      addMeeting({
        title: title.trim(),
        dateOnly,
        timeIST: timeIST.trim() || undefined,
        meetLink: meetLink.trim() || undefined,
        attendees,
        agenda: agenda.trim() || undefined,
        status: "scheduled",
      });
    }
    setModalOpen(false);
  };

  const handleSaveSummary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summaryTarget) return;
    const actionItems = actionsInput
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    updateMeeting(summaryTarget.id, {
      status: "completed",
      summary: summaryText.trim() || undefined,
      decisions: decisionsText.trim() || undefined,
      actionItems,
    });
    setSummaryTarget(null);
  };

  const statusTone = (status: MeetingStatus) =>
    status === "completed" ? "emerald" : status === "cancelled" ? "rose" : "sky";

  return (
    <AppShell
      title="Meetings"
      subtitle="Schedule team syncs and keep permanent post-meet summaries."
      actions={
        <Button variant="primary" size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          Schedule Meet
        </Button>
      }
    >
      <div className="space-y-4 max-w-4xl">
        {meetings.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No meetings scheduled"
            description="Schedule a sync for Kevin, Leela, and Shiloh, then log its summary right here."
            action={
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" />
                Schedule Meet
              </Button>
            }
          />
        ) : (
          <StaggerGrid className="space-y-3">
            {meetings.map((m) => (
              <StaggerItem key={m.id}>
                <SpotlightCard className="p-5 space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                        {m.title}
                      </h2>
                      <Badge tone={statusTone(m.status)}>{m.status}</Badge>
                    </div>
                    <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatDateOnly(m.dateOnly)}
                      {m.timeIST ? ` · ${m.timeIST} IST` : ""}
                      {m.attendees.length > 0
                        ? ` · ${m.attendees.join(", ")}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {m.meetLink && (
                      <a
                        href={m.meetLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button size="sm" variant="secondary">
                          Join
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openSummary(m)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      {m.summary ? "Edit Summary" : "Add Summary"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(m)}
                      aria-label="Edit meeting"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteMeeting(m.id)}
                      aria-label="Delete meeting"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                    </Button>
                  </div>
                </div>

                {m.agenda && (
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      Agenda:
                    </span>{" "}
                    {m.agenda}
                  </p>
                )}

                {(m.summary || m.decisions || (m.actionItems && m.actionItems.length > 0)) && (
                  <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-[#1B2C31] dark:bg-[#0D1417]">
                    {m.summary && (
                      <p className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
                        <span className="font-semibold">Summary:</span> {m.summary}
                      </p>
                    )}
                    {m.decisions && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-300">
                        <span className="font-semibold">Decisions:</span> {m.decisions}
                      </p>
                    )}
                    {m.actionItems && m.actionItems.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Action Items
                        </p>
                        {m.actionItems.map((item, idx) => (
                          <div
                            key={`${m.id}-action-${idx}`}
                            className="flex items-center justify-between gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                          >
                            <span className="truncate">• {item}</span>
                            <button
                              type="button"
                              onClick={() =>
                                addTask({
                                  title: item,
                                  description: `From meeting: ${m.title} (${m.dateOnly})`,
                                  status: "To Do",
                                  priority: "Medium",
                                })
                              }
                              className="shrink-0 rounded-md border border-[#5BB5C0]/30 bg-[#5BB5C0]/10 px-2 py-0.5 text-[10px] font-medium text-[#0284C7] dark:text-[#5BB5C0] hover:bg-[#5BB5C0]/20 cursor-pointer"
                            >
                              + Task
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                </SpotlightCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </div>

      {/* Create / Edit Meeting Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Meeting" : "Schedule Meeting"}
        subtitle="Synced live in Cloud Firestore (Asia/Kolkata)."
      >
        <form onSubmit={handleSaveMeeting} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
              Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekly Sync"
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                Date (IST) *
              </label>
              <input
                required
                type="date"
                value={dateOnly}
                onChange={(e) => setDateOnly(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                Time (IST)
              </label>
              <input
                type="time"
                value={timeIST}
                onChange={(e) => setTimeIST(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
              Meeting Link
            </label>
            <input
              value={meetLink}
              onChange={(e) => setMeetLink(e.target.value)}
              placeholder="https://meet.google.com/..."
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
              Attendees
            </label>
            <input
              value={attendeesInput}
              onChange={(e) => setAttendeesInput(e.target.value)}
              placeholder="Comma-separated names"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
              Agenda
            </label>
            <textarea
              rows={2}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="Topics to cover..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? "Save Changes" : "Schedule"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Post-Meet Summary Modal */}
      <Modal
        open={Boolean(summaryTarget)}
        onClose={() => setSummaryTarget(null)}
        title="Post-Meet Summary"
        subtitle={summaryTarget?.title}
      >
        <form onSubmit={handleSaveSummary} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
              Summary
            </label>
            <textarea
              rows={3}
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              placeholder="What was discussed..."
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
              Key Decisions
            </label>
            <textarea
              rows={2}
              value={decisionsText}
              onChange={(e) => setDecisionsText(e.target.value)}
              placeholder="What the team agreed on..."
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
              Action Items (one per line)
            </label>
            <textarea
              rows={3}
              value={actionsInput}
              onChange={(e) => setActionsInput(e.target.value)}
              placeholder="One action item per line..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSummaryTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Summary
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
