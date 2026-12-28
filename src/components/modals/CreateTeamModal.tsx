"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Calendar,
  Check,
  FileText,
  Flag,
  Plus,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  formatCountdownLabel,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { playClick, playStamp } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";

interface CreateTeamModalProps {
  open: boolean;
  onClose: () => void;
}

const INPUT_CLASS =
  "w-full rounded-xl border border-[#DCE3E7] bg-[#F6F8F9] text-[#0F172A] placeholder:text-[#526270]/60 transition-all duration-150 focus:border-[#0E7490] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20 dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/60 dark:focus:border-[#5BB5C0] dark:focus:bg-[#0B1114] dark:focus:ring-[#5BB5C0]/20";

const LABEL_CLASS =
  "flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]";

export function CreateTeamModal({ open, onClose }: CreateTeamModalProps) {
  const { createTeamWithDeadline, nowMs } = useCalyx();

  const [teamName, setTeamName] = useState("");
  const [deadlineTitle, setDeadlineTitle] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [memberDraft, setMemberDraft] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const memberInputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const countdownLabel = useMemo(() => {
    if (!deadlineDate) return null;
    const days = getDaysRemainingIST({
      isAllDay: true,
      dateOnly: deadlineDate,
      nowMs,
    });
    return {
      days,
      text: formatCountdownLabel(days),
    };
  }, [deadlineDate, nowMs]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const resetAndClose = () => {
    clearCloseTimer();
    setTeamName("");
    setDeadlineTitle("");
    setDeadlineDate("");
    setMemberDraft("");
    setMembers([]);
    setNotes("");
    setSubmitted(false);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        clearCloseTimer();
        setTeamName("");
        setDeadlineTitle("");
        setDeadlineDate("");
        setMemberDraft("");
        setMembers([]);
        setNotes("");
        setSubmitted(false);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const addMember = (raw: string) => {
    const cleaned = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (cleaned.length === 0) return;

    let addedAny = false;
    setMembers((prev) => {
      const next = [...prev];
      for (const name of cleaned) {
        if (!next.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
          next.push(name);
          addedAny = true;
        }
      }
      return next;
    });
    if (addedAny) {
      playClick();
    }
    setMemberDraft("");
  };

  const removeMember = (name: string) => {
    playClick();
    setMembers((prev) => prev.filter((m) => m !== name));
  };

  const handleMemberKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addMember(memberDraft);
    } else if (e.key === "Backspace" && !memberDraft && members.length > 0) {
      playClick();
      setMembers((prev) => prev.slice(0, -1));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitted) return;
    if (!teamName.trim() || !deadlineTitle.trim() || !deadlineDate) return;

    const finalMembers = [...members];
    if (memberDraft.trim()) {
      const extra = memberDraft
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const name of extra) {
        if (!finalMembers.some((m) => m.toLowerCase() === name.toLowerCase())) {
          finalMembers.push(name);
        }
      }
    }

    createTeamWithDeadline({
      name: teamName.trim(),
      deadlineTitle: deadlineTitle.trim(),
      deadlineDate,
      description: notes.trim() || undefined,
      members: finalMembers,
    });

    playStamp();
    setSubmitted(true);
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      resetAndClose();
    }, 850);
  };

  const canSubmit = Boolean(teamName.trim() && deadlineTitle.trim() && deadlineDate);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-team-heading"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              playClick();
              resetAndClose();
            }}
            className="fixed inset-0 bg-[#0F172A]/40 dark:bg-black/75 backdrop-blur-sm"
          />

          {/* Modal Surface */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-[540px] overflow-hidden rounded-2xl border border-[#DCE3E7] bg-[#FFFFFF] shadow-2xl dark:border-[#182A30] dark:bg-[#0B1114]"
          >
            {/* Subtle top accent line */}
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#0E7490] dark:via-[#5BB5C0] to-transparent opacity-80" />

            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                  className="flex flex-col items-center justify-center px-8 py-14 text-center"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 20, delay: 0.05 }}
                    className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  >
                    <Check className="h-6 w-6" strokeWidth={2.5} />
                  </motion.div>
                  <h3 className="text-base font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                    Team created &amp; scheduled
                  </h3>
                  <p className="mt-1 text-xs text-[#526270] dark:text-[#8FA3AD]">
                    {deadlineTitle} is now on your shared IST calendar.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-5 sm:p-6"
                >
                  {/* Header */}
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <motion.div
                        initial={{ rotate: -8, scale: 0.85 }}
                        animate={{ rotate: 0, scale: 1 }}
                        transition={{ type: "spring", stiffness: 400, damping: 24 }}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0E7490]/25 bg-[#0E7490]/10 text-[#0E7490] dark:border-[#5BB5C0]/30 dark:bg-[#5BB5C0]/10 dark:text-[#5BB5C0]"
                      >
                        <Sparkles className="h-4 w-4" />
                      </motion.div>
                      <div>
                        <h2
                          id="create-team-heading"
                          className="text-base font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
                        >
                          Create Team &amp; Deadline
                        </h2>
                        <p className="mt-0.5 text-xs text-[#526270] dark:text-[#8FA3AD]">
                          Launch a squad and pin its key milestone to your calendar.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        resetAndClose();
                      }}
                      aria-label="Close modal"
                      className="rounded-lg p-1.5 text-[#526270] transition-colors hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#5BB5C0] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Team Name */}
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.04, duration: 0.22 }}
                      className="space-y-1.5"
                    >
                      <label htmlFor="ct-name" className={LABEL_CLASS}>
                        <Users className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                        Team Name <span className="text-rose-500 dark:text-rose-400">*</span>
                      </label>
                      <input
                        id="ct-name"
                        type="text"
                        required
                        autoFocus
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        placeholder="Enter team name"
                        className={`${INPUT_CLASS} h-10 px-3.5 text-xs font-medium`}
                      />
                    </motion.div>

                    {/* Deadline Title & Date */}
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08, duration: 0.22 }}
                      className="grid gap-3 sm:grid-cols-2"
                    >
                      <div className="space-y-1.5">
                        <label htmlFor="ct-title" className={LABEL_CLASS}>
                          <Flag className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                          Deadline Title <span className="text-rose-500 dark:text-rose-400">*</span>
                        </label>
                        <input
                          id="ct-title"
                          type="text"
                          required
                          value={deadlineTitle}
                          onChange={(e) => setDeadlineTitle(e.target.value)}
                          placeholder="e.g. Submission round"
                          className={`${INPUT_CLASS} h-10 px-3.5 text-xs`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="ct-date" className={LABEL_CLASS}>
                            <Calendar className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                            Deadline Date <span className="text-rose-500 dark:text-rose-400">*</span>
                          </label>
                          <AnimatePresence>
                            {countdownLabel && countdownLabel.days !== null && (
                              <motion.span
                                key={countdownLabel.text}
                                initial={{ opacity: 0, scale: 0.85 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.85 }}
                                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap ${
                                  countdownLabel.days < 0
                                    ? "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                                    : countdownLabel.days <= 3
                                    ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                    : "border-[#0E7490]/25 bg-[#0E7490]/10 text-[#0E7490] dark:border-[#5BB5C0]/25 dark:bg-[#5BB5C0]/10 dark:text-[#5BB5C0]"
                                }`}
                              >
                                {countdownLabel.text}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>
                        <input
                          id="ct-date"
                          type="date"
                          required
                          value={deadlineDate}
                          onChange={(e) => setDeadlineDate(e.target.value)}
                          className={`${INPUT_CLASS} h-10 px-3.5 font-mono text-xs [color-scheme:light] dark:[color-scheme:dark]`}
                        />
                      </div>
                    </motion.div>

                    {/* Interactive Member Chips */}
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12, duration: 0.22 }}
                      className="space-y-1.5"
                    >
                      <label htmlFor="ct-members" className={LABEL_CLASS}>
                        <UserPlus className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                        Team Members
                        {members.length > 0 && (
                          <span className="ml-auto font-mono text-[10px] text-[#0E7490] dark:text-[#5BB5C0]">
                            {members.length} added
                          </span>
                        )}
                      </label>
                      <div
                        onClick={() => memberInputRef.current?.focus()}
                        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#DCE3E7] bg-[#F6F8F9] p-2 transition-all cursor-text focus-within:border-[#0E7490] focus-within:bg-[#FFFFFF] focus-within:ring-2 focus-within:ring-[#0E7490]/20 dark:border-[#182A30] dark:bg-[#111B1F] dark:focus-within:border-[#5BB5C0] dark:focus-within:bg-[#0B1114] dark:focus-within:ring-[#5BB5C0]/20"
                      >
                        <AnimatePresence>
                          {members.map((name) => (
                            <motion.span
                              key={name}
                              initial={{ opacity: 0, scale: 0.75 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.75 }}
                              transition={{ type: "spring", stiffness: 450, damping: 26 }}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0E7490]/25 bg-[#EEF3F5] pl-1.5 pr-1 py-0.5 text-[11px] font-medium text-[#0F172A] dark:border-[#5BB5C0]/25 dark:bg-[#111B1F] dark:text-[#5BB5C0]"
                            >
                              <span className="flex h-4 w-4 items-center justify-center rounded-md bg-[#0E7490]/15 font-mono text-[9px] font-semibold uppercase text-[#0E7490] dark:bg-[#5BB5C0]/20 dark:text-[#F1F5F9]">
                                {name.slice(0, 1)}
                              </span>
                              {name}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeMember(name);
                                }}
                                aria-label={`Remove ${name}`}
                                className="rounded p-0.5 text-[#526270] transition-colors hover:bg-[#DCE3E7] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#182A30] dark:hover:text-[#F1F5F9] cursor-pointer"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </motion.span>
                          ))}
                        </AnimatePresence>
                        <input
                          ref={memberInputRef}
                          id="ct-members"
                          type="text"
                          value={memberDraft}
                          onChange={(e) => setMemberDraft(e.target.value)}
                          onKeyDown={handleMemberKeyDown}
                          onBlur={() => addMember(memberDraft)}
                          placeholder={
                            members.length === 0
                              ? "Type a name & press Enter..."
                              : "Add another..."
                          }
                          className="min-w-[140px] flex-1 bg-transparent px-1.5 py-1 text-xs text-[#0F172A] placeholder:text-[#526270]/60 focus:outline-none dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/60"
                        />
                      </div>
                      <p className="text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                        Press Enter or comma to add each teammate.
                      </p>
                    </motion.div>

                    {/* Notes */}
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.16, duration: 0.22 }}
                      className="space-y-1.5"
                    >
                      <label htmlFor="ct-notes" className={LABEL_CLASS}>
                        <FileText className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
                        Notes
                      </label>
                      <textarea
                        id="ct-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Optional deliverable details or links..."
                        className={`${INPUT_CLASS} resize-none px-3.5 py-2.5 text-xs leading-relaxed`}
                      />
                    </motion.div>

                    {/* Footer */}
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2, duration: 0.22 }}
                      className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE3E7] pt-4 dark:border-[#182A30]"
                    >
                      <span className="font-mono text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                        Timezone: Asia/Kolkata (IST)
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={resetAndClose}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          variant="primary"
                          disabled={!canSubmit}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Create Team
                        </Button>
                      </div>
                    </motion.div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
