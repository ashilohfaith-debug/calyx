"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  ExternalLink,
  ListChecks,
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
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { StaggerGrid } from "@/components/motion/ScrollReveal";
import { TactileStampButton } from "@/components/motion/TactileStamp";
import { TiltCard } from "@/components/motion/TiltCard";
import { formatDateOnly, getTodayISTDateOnly } from "@/lib/dates/ist";
import { playClick, playStamp } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import { cn } from "@/lib/utils";
import type { Meeting, MeetingStatus } from "@/types/calyx";

type MeetingFilter = "all" | "scheduled" | "completed";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#050809] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/75 dark:focus:border-[#5BB5C0] [color-scheme:light] dark:[color-scheme:dark]";

export default function MeetingsPage() {
  const { meetings, nowMs, addMeeting, updateMeeting, deleteMeeting, addTask } =
    useCalyx();
  const [filter, setFilter] = useState<MeetingFilter>("all");
  const [addedActions, setAddedActions] = useState<Record<string, boolean>>({});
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

  const counts = useMemo(() => {
    let scheduled = 0;
    let completed = 0;
    for (const m of meetings) {
      if (m.status === "scheduled") scheduled += 1;
      else if (m.status === "completed") completed += 1;
    }
    return {
      all: meetings.length,
      scheduled,
      completed,
    };
  }, [meetings]);

  const filterTabs = useMemo(
    () => [
      { value: "all" as const, label: "All", count: counts.all },
      { value: "scheduled" as const, label: "Scheduled", count: counts.scheduled },
      { value: "completed" as const, label: "Completed", count: counts.completed },
    ],
    [counts]
  );

  const filteredMeetings = useMemo(() => {
    if (filter === "all") return meetings;
    return meetings.filter((m) => m.status === filter);
  }, [meetings, filter]);

  const openCreate = () => {
    playClick();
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
    playClick();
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
    playClick();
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
    playClick();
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
    playStamp();
    setSummaryTarget(null);
  };

  const handleToggleStamp = (m: Meeting) => {
    const nextStatus: MeetingStatus =
      m.status === "completed" ? "scheduled" : "completed";
    updateMeeting(m.id, { status: nextStatus });
  };

  const handleConvertActionToTask = (m: Meeting, item: string, idx: number) => {
    const key = `${m.id}::${idx}::${item}`;
    if (addedActions[key]) return;
    addTask({
      title: item,
      description: `From meeting: ${m.title} (${m.dateOnly})`,
      status: "To Do",
      priority: "Medium",
    });
    playStamp();
    setAddedActions((prev) => ({ ...prev, [key]: true }));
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AnimatedTabs
            items={filterTabs}
            value={filter}
            onChange={(next) => {
              playClick();
              setFilter(next);
            }}
            layoutId="meetings-filter-tab"
          />
        </div>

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
        ) : filteredMeetings.length === 0 ? (
          <EmptyState
            icon={Video}
            title={`No ${filter} meetings`}
            description={`There are currently no ${filter} meetings in the log.`}
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  playClick();
                  setFilter("all");
                }}
              >
                Show All Meetings
              </Button>
            }
          />
        ) : (
          <StaggerGrid className="space-y-3">
            <AnimatePresence mode="popLayout">
              {filteredMeetings.map((m) => (
                <motion.div
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{
                    layout: { type: "spring", stiffness: 360, damping: 30 },
                    duration: 0.28,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <TiltCard
                    maxTilt={3.5}
                    className={cn(
                      "p-5 space-y-3.5",
                      m.status === "completed" &&
                        "border-emerald-500/25 dark:border-emerald-500/25"
                    )}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                            {m.title}
                          </h2>
                          <Badge tone={statusTone(m.status)}>{m.status}</Badge>
                        </div>
                        <p className="font-mono text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                          {formatDateOnly(m.dateOnly)}
                          {m.timeIST ? ` · ${m.timeIST} IST` : ""}
                          {m.attendees.length > 0
                            ? ` · ${m.attendees.join(", ")}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <TactileStampButton
                          stamped={m.status === "completed"}
                          label="Mark Done"
                          stampedLabel="Completed"
                          onStamp={() => handleToggleStamp(m)}
                        />
                        {m.meetLink && (
                          <a
                            href={m.meetLink}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => playClick()}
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
                          onClick={() => {
                            playClick();
                            deleteMeeting(m.id);
                          }}
                          aria-label="Delete meeting"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                        </Button>
                      </div>
                    </div>

                    {m.agenda && (
                      <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                        <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          Agenda:
                        </span>{" "}
                        {m.agenda}
                      </p>
                    )}

                    {(m.summary ||
                      m.decisions ||
                      (m.actionItems && m.actionItems.length > 0)) && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="divide-y divide-[#DCE3E7] rounded-xl border border-[#DCE3E7] bg-[#EEF3F5]/60 dark:divide-[#182A30] dark:border-[#182A30] dark:bg-[#111B1F]/70"
                      >
                        {m.summary && (
                          <div className="p-3.5">
                            <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E7490] dark:text-[#5BB5C0]">
                              Summary
                            </p>
                            <p className="text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                              {m.summary}
                            </p>
                          </div>
                        )}
                        {m.decisions && (
                          <div className="p-3.5">
                            <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E7490] dark:text-[#5BB5C0]">
                              Key Decisions
                            </p>
                            <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
                              {m.decisions}
                            </p>
                          </div>
                        )}
                        {m.actionItems && m.actionItems.length > 0 && (
                          <div className="space-y-2 p-3.5">
                            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E7490] dark:text-[#5BB5C0]">
                              <ListChecks className="h-3 w-3" />
                              Action Items
                            </div>
                            <div className="space-y-1.5">
                              {m.actionItems.map((item, idx) => {
                                const actionKey = `${m.id}::${idx}::${item}`;
                                const isAdded = Boolean(addedActions[actionKey]);
                                return (
                                  <div
                                    key={`${m.id}-action-${idx}`}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#F1F5F9]"
                                  >
                                    <span className="truncate">• {item}</span>
                                    <motion.button
                                      type="button"
                                      whileTap={isAdded ? undefined : { scale: 0.94 }}
                                      onClick={() =>
                                        handleConvertActionToTask(m, item, idx)
                                      }
                                      disabled={isAdded}
                                      className={cn(
                                        "shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                                        isAdded
                                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/40 dark:text-emerald-300 cursor-default"
                                          : "border-[#0E7490]/30 bg-[#0E7490]/10 text-[#0E7490] hover:bg-[#0E7490]/20 dark:border-[#5BB5C0]/35 dark:bg-[#5BB5C0]/10 dark:text-[#5BB5C0] dark:hover:bg-[#5BB5C0]/20 cursor-pointer"
                                      )}
                                    >
                                      <AnimatePresence mode="wait" initial={false}>
                                        {isAdded ? (
                                          <motion.span
                                            key="added"
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.85 }}
                                            transition={{
                                              type: "spring",
                                              stiffness: 460,
                                              damping: 24,
                                            }}
                                            className="inline-block"
                                          >
                                            Added to Tasks ✓
                                          </motion.span>
                                        ) : (
                                          <motion.span
                                            key="add"
                                            initial={{ opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.85 }}
                                            transition={{ duration: 0.14 }}
                                            className="inline-block"
                                          >
                                            + Task
                                          </motion.span>
                                        )}
                                      </AnimatePresence>
                                    </motion.button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </TiltCard>
                </motion.div>
              ))}
            </AnimatePresence>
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
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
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
