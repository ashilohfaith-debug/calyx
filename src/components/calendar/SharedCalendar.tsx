"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { HudFrame } from "@/components/motion/HudFrame";
import { TactileStampButton } from "@/components/motion/TactileStamp";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  formatCountdownLabel,
  formatDateOnly,
  formatISTDateTime,
  getDaysRemainingIST,
  getTodayISTDateOnly,
} from "@/lib/dates/ist";
import { playClick } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import type { Meeting, Milestone } from "@/types/calyx";

type CalendarView = "year" | "month" | "week" | "agenda";

type SelectedItem =
  | { kind: "milestone"; id: string }
  | { kind: "meeting"; id: string };

type CalendarEntry =
  | { kind: "milestone"; key: string; sortTime: string; milestone: Milestone; isOverdue: boolean }
  | { kind: "meeting"; key: string; sortTime: string; meeting: Meeting; isOverdue: boolean };

const VIEW_TABS: { value: CalendarView; label: string }[] = [
  { value: "year", label: "Year" },
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "agenda", label: "Agenda" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toDateOnly(year: number, monthIndex: number, day: number): string {
  const dt = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMilestoneDateOnly(ms: Milestone): string | null {
  if (ms.isAllDay && ms.dateOnly) return ms.dateOnly;
  if (ms.dueAt) {
    const parsed = new Date(ms.dueAt);
    if (!Number.isNaN(parsed.getTime())) {
      return getTodayISTDateOnly(parsed);
    }
  }
  return ms.dateOnly || null;
}

function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? ""
    : `https://${trimmed}`;
  if (!withScheme) return null;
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

function getMilestoneSortTime(ms: Milestone): string {
  if (!ms.isAllDay && ms.dueAt) {
    const parsed = new Date(ms.dueAt);
    if (!Number.isNaN(parsed.getTime())) {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(parsed);
      const hh = parts.find((p) => p.type === "hour")?.value ?? "23";
      const mm = parts.find((p) => p.type === "minute")?.value ?? "59";
      return `${hh}:${mm}`;
    }
  }
  return "00:00";
}

function getMilestoneTone(
  status: Milestone["status"],
  days: number | null
): "emerald" | "neutral" | "rose" | "amber" | "sky" {
  if (status === "completed") return "emerald";
  if (status === "cancelled") return "neutral";
  if (days !== null && days < 0) return "rose";
  if (days === 0) return "amber";
  return "sky";
}

function getMeetingTone(
  status: Meeting["status"],
  days: number | null
): "emerald" | "neutral" | "rose" | "amber" {
  if (status === "completed") return "emerald";
  if (status === "cancelled") return "neutral";
  if (days !== null && days < 0) return "rose";
  return "amber";
}

function getEntryChipClass(entry: CalendarEntry): string {
  if (entry.kind === "meeting") {
    const m = entry.meeting;
    if (m.status === "completed") {
      return "border-emerald-200 border-dashed bg-emerald-50 text-emerald-700 line-through dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300";
    }
    if (m.status === "cancelled") {
      return "border-[#DCE3E7] border-dashed bg-[#EEF3F5] text-[#526270] line-through opacity-75 dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]";
    }
    if (entry.isOverdue) {
      return "border-rose-200 border-dashed bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20";
    }
    return "border-amber-200 border-dashed bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20";
  }

  const ms = entry.milestone;
  if (ms.status === "completed") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 line-through dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300";
  }
  if (ms.status === "cancelled") {
    return "border-[#DCE3E7] bg-[#EEF3F5] text-[#526270] line-through opacity-75 dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]";
  }
  if (entry.isOverdue) {
    return "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20";
  }
  return "border-[#0E7490]/25 bg-[#0E7490]/10 text-[#0E7490] hover:bg-[#0E7490]/20 dark:border-[#5BB5C0]/35 dark:bg-[#5BB5C0]/15 dark:text-[#F1F5F9] dark:hover:bg-[#5BB5C0]/25";
}

function getEntryDotColor(entry: CalendarEntry): string {
  if (entry.kind === "meeting") {
    if (entry.meeting.status === "completed") return "bg-emerald-500 dark:bg-emerald-400";
    if (entry.meeting.status === "cancelled") return "bg-[#526270]/50 dark:bg-[#8FA3AD]/50";
    if (entry.isOverdue) return "bg-rose-500 dark:bg-rose-400";
    return "bg-amber-500 dark:bg-amber-400";
  }
  if (entry.milestone.status === "completed") return "bg-emerald-500 dark:bg-emerald-400";
  if (entry.milestone.status === "cancelled") return "bg-[#526270]/50 dark:bg-[#8FA3AD]/50";
  if (entry.isOverdue) return "bg-rose-500 dark:bg-rose-400";
  return "bg-[#0E7490] dark:bg-[#5BB5C0]";
}

export function SharedCalendar() {
  const {
    milestones,
    meetings,
    hackathons,
    teams,
    members,
    nowMs,
    updateMilestoneStatus,
    deleteMilestone,
    updateMeeting,
  } = useCalyx();
  const [view, setView] = useState<CalendarView>("month");
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [manualCursor, setManualCursor] = useState<{
    year: number;
    month: number;
    day: number;
  } | null>(null);

  const todayStr = useMemo(
    () => (nowMs ? getTodayISTDateOnly(new Date(nowMs)) : ""),
    [nowMs]
  );

  // Derives initial view from real IST today once hydrated without effect state sync
  const cursor = useMemo(() => {
    if (manualCursor) return manualCursor;
    if (todayStr) {
      const [y, m, d] = todayStr.split("-").map(Number);
      return { year: y, month: m - 1, day: d };
    }
    return { year: 2026, month: 0, day: 1 };
  }, [manualCursor, todayStr]);

  const selectedMilestone = useMemo(
    () =>
      selected?.kind === "milestone"
        ? milestones.find((m) => m.id === selected.id) ?? null
        : null,
    [milestones, selected]
  );

  const selectedMeeting = useMemo(
    () =>
      selected?.kind === "meeting"
        ? meetings.find((m) => m.id === selected.id) ?? null
        : null,
    [meetings, selected]
  );

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    const push = (dateKey: string, entry: CalendarEntry) => {
      const list = map.get(dateKey) ?? [];
      list.push(entry);
      map.set(dateKey, list);
    };

    for (const ms of milestones) {
      const key = getMilestoneDateOnly(ms);
      if (!key) continue;
      const days = getDaysRemainingIST({
        isAllDay: ms.isAllDay,
        dateOnly: key,
        dueAt: ms.dueAt,
        nowMs,
      });
      push(key, {
        kind: "milestone",
        key: `ms-${ms.id}`,
        sortTime: getMilestoneSortTime(ms),
        milestone: ms,
        isOverdue: ms.status === "pending" && days !== null && days < 0,
      });
    }

    for (const meeting of meetings) {
      if (!meeting.dateOnly) continue;
      const days = getDaysRemainingIST({
        isAllDay: true,
        dateOnly: meeting.dateOnly,
        nowMs,
      });
      push(meeting.dateOnly, {
        kind: "meeting",
        key: `meet-${meeting.id}`,
        sortTime: meeting.timeIST ?? "00:00",
        meeting,
        isOverdue: meeting.status === "scheduled" && days !== null && days < 0,
      });
    }

    for (const [dateKey, list] of map.entries()) {
      list.sort((a, b) => {
        if (a.sortTime !== b.sortTime) return a.sortTime.localeCompare(b.sortTime);
        if (a.kind !== b.kind) return a.kind === "meeting" ? -1 : 1;
        return 0;
      });
      map.set(dateKey, list);
    }

    return map;
  }, [milestones, meetings, nowMs]);

  const monthCells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(cursor.year, cursor.month, 1, 12));
    const startWeekday = firstOfMonth.getUTCDay();
    const daysInMonth = new Date(
      Date.UTC(cursor.year, cursor.month + 1, 0, 12)
    ).getUTCDate();

    const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];
    for (let i = startWeekday - 1; i >= 0; i--) {
      const dt = new Date(Date.UTC(cursor.year, cursor.month, -i, 12));
      cells.push({
        dateStr: toDateOnly(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()),
        dayNum: dt.getUTCDate(),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: toDateOnly(cursor.year, cursor.month, d),
        dayNum: d,
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const offset = cells.length - (startWeekday + daysInMonth) + 1;
      const dt = new Date(Date.UTC(cursor.year, cursor.month + 1, offset, 12));
      cells.push({
        dateStr: toDateOnly(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()),
        dayNum: dt.getUTCDate(),
        inMonth: false,
      });
    }
    return cells;
  }, [cursor.year, cursor.month]);

  const weekCells = useMemo(() => {
    const base = new Date(Date.UTC(cursor.year, cursor.month, cursor.day, 12));
    const weekday = base.getUTCDay();
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(
        Date.UTC(cursor.year, cursor.month, cursor.day - weekday + i, 12)
      );
      return {
        dateStr: toDateOnly(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()),
        dayNum: dt.getUTCDate(),
        weekday: WEEKDAYS[i],
        monthShort: MONTH_NAMES[dt.getUTCMonth()].slice(0, 3),
      };
    });
  }, [cursor]);

  const agendaEntries = useMemo(() => {
    const items: { dateKey: string; entry: CalendarEntry }[] = [];

    for (const ms of milestones) {
      const key = getMilestoneDateOnly(ms) ?? "";
      const days = key
        ? getDaysRemainingIST({
            isAllDay: ms.isAllDay,
            dateOnly: key,
            dueAt: ms.dueAt,
            nowMs,
          })
        : null;
      items.push({
        dateKey: key,
        entry: {
          kind: "milestone",
          key: `ms-${ms.id}`,
          sortTime: getMilestoneSortTime(ms),
          milestone: ms,
          isOverdue: ms.status === "pending" && days !== null && days < 0,
        },
      });
    }

    for (const meeting of meetings) {
      const key = meeting.dateOnly || "";
      const days = key
        ? getDaysRemainingIST({
            isAllDay: true,
            dateOnly: key,
            nowMs,
          })
        : null;
      items.push({
        dateKey: key,
        entry: {
          kind: "meeting",
          key: `meet-${meeting.id}`,
          sortTime: meeting.timeIST ?? "00:00",
          meeting,
          isOverdue: meeting.status === "scheduled" && days !== null && days < 0,
        },
      });
    }

    items.sort((a, b) => {
      if (!a.dateKey && !b.dateKey) return 0;
      if (!a.dateKey) return 1;
      if (!b.dateKey) return -1;
      if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
      return a.entry.sortTime.localeCompare(b.entry.sortTime);
    });

    return items;
  }, [milestones, meetings, nowMs]);

  const headerLabel = useMemo(() => {
    if (view === "year") return String(cursor.year);
    if (view === "week" && weekCells.length === 7) {
      const first = weekCells[0];
      const last = weekCells[6];
      if (first.monthShort === last.monthShort) {
        return `${first.monthShort} ${first.dayNum}–${last.dayNum}, ${cursor.year}`;
      }
      return `${first.monthShort} ${first.dayNum} – ${last.monthShort} ${last.dayNum}, ${cursor.year}`;
    }
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      month: "long",
      year: "numeric",
    }).format(new Date(Date.UTC(cursor.year, cursor.month, 1, 12)));
  }, [view, cursor.year, cursor.month, weekCells]);

  const yearMonths = useMemo(() => {
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const firstOfMonth = new Date(Date.UTC(cursor.year, monthIndex, 1, 12));
      const startWeekday = firstOfMonth.getUTCDay();
      const daysInMonth = new Date(
        Date.UTC(cursor.year, monthIndex + 1, 0, 12)
      ).getUTCDate();
      const blanks = Array.from({ length: startWeekday }, () => null);
      const days = Array.from({ length: daysInMonth }, (_, i) => {
        const dayNum = i + 1;
        return {
          dayNum,
          dateStr: toDateOnly(cursor.year, monthIndex, dayNum),
        };
      });
      return {
        monthIndex,
        name: MONTH_NAMES[monthIndex],
        cells: [...blanks, ...days],
      };
    });
  }, [cursor.year]);

  const overdueCount = useMemo(() => {
    let count = 0;
    for (const ms of milestones) {
      if (ms.status !== "pending") continue;
      const key = getMilestoneDateOnly(ms);
      if (!key) continue;
      const days = getDaysRemainingIST({
        isAllDay: ms.isAllDay,
        dateOnly: key,
        dueAt: ms.dueAt,
        nowMs,
      });
      if (days !== null && days < 0) count += 1;
    }
    return count;
  }, [milestones, nowMs]);

  const navigate = (dir: -1 | 1) => {
    playClick();
    if (view === "year") {
      setManualCursor({
        year: cursor.year + dir,
        month: cursor.month,
        day: cursor.day,
      });
    } else if (view === "week") {
      const dt = new Date(
        Date.UTC(cursor.year, cursor.month, cursor.day + dir * 7, 12)
      );
      setManualCursor({
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth(),
        day: dt.getUTCDate(),
      });
    } else {
      const dt = new Date(Date.UTC(cursor.year, cursor.month + dir, 1, 12));
      setManualCursor({
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth(),
        day: 1,
      });
    }
  };

  const goToday = () => {
    playClick();
    setManualCursor(null);
  };

  const handleViewChange = (next: CalendarView) => {
    playClick();
    setView(next);
  };

  const openEntry = (entry: CalendarEntry) => {
    playClick();
    if (entry.kind === "milestone") {
      setSelected({ kind: "milestone", id: entry.milestone.id });
    } else {
      setSelected({ kind: "meeting", id: entry.meeting.id });
    }
  };

  const isSelectedTeamMilestone = Boolean(
    selectedMilestone?.hackathonId.startsWith("team-")
  );
  const selectedHackathon =
    selectedMilestone && !isSelectedTeamMilestone
      ? hackathons.find((h) => h.id === selectedMilestone.hackathonId)
      : undefined;
  const selectedTeam =
    selectedMilestone && isSelectedTeamMilestone
      ? teams.find((t) => t.id === selectedMilestone.hackathonId)
      : undefined;
  const selectedOwner = selectedMilestone
    ? members.find((m) => m.id === selectedMilestone.assignedMemberId)
    : undefined;
  const selectedMilestoneDays = selectedMilestone
    ? getDaysRemainingIST({
        isAllDay: selectedMilestone.isAllDay,
        dateOnly: getMilestoneDateOnly(selectedMilestone) ?? undefined,
        dueAt: selectedMilestone.dueAt,
        nowMs,
      })
    : null;
  const selectedMeetingDays = selectedMeeting
    ? getDaysRemainingIST({
        isAllDay: true,
        dateOnly: selectedMeeting.dateOnly,
        nowMs,
      })
    : null;
  const selectedMeetUrl = getSafeExternalUrl(selectedMeeting?.meetLink);

  return (
    <HudFrame label="IST SCHEDULE" className="mt-2 p-4 sm:p-5 space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#DCE3E7] bg-[#EEF3F5]/75 p-2.5 dark:border-[#182A30] dark:bg-[#0B1114]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="inline-flex shrink-0 items-center rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] p-0.5 shadow-2xs dark:border-[#182A30] dark:bg-[#111B1F]">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Previous"
              className="rounded-md p-1.5 text-[#526270] transition-colors hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#182A30] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium text-[#0F172A] transition-colors hover:bg-[#EEF3F5] dark:text-[#5BB5C0] dark:hover:bg-[#182A30] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Next"
              className="rounded-md p-1.5 text-[#526270] transition-colors hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#182A30] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <h2 className="truncate text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {headerLabel}
          </h2>
        </div>

        <div className="max-w-full overflow-x-auto pb-0.5 sm:pb-0">
          <AnimatedTabs
            layoutId="calendar-view-tabs"
            items={VIEW_TABS}
            value={view}
            onChange={handleViewChange}
          />
        </div>
      </div>

      {/* Subtle Status Dot Legend */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1 text-[11px] text-[#526270] dark:text-[#8FA3AD]">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0E7490] dark:bg-[#5BB5C0]" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" />
            Overdue{overdueCount > 0 ? ` (${overdueCount})` : ""}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" />
            Meetings
          </span>
        </div>
        <span className="font-mono text-[10px] text-[#526270]/90 dark:text-[#8FA3AD]/90">
          {milestones.length} milestone{milestones.length === 1 ? "" : "s"} ·{" "}
          {meetings.length} meeting{meetings.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* View Panels with Smooth Fade + Slide */}
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Year View */}
          {view === "year" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {yearMonths.map((m) => (
                <div
                  key={m.monthIndex}
                  className="rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] p-3.5 transition-colors hover:border-[#0E7490]/40 dark:border-[#182A30] dark:bg-[#0B1114] dark:hover:border-[#5BB5C0]/40"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setManualCursor({
                        year: cursor.year,
                        month: m.monthIndex,
                        day: 1,
                      });
                      setView("month");
                    }}
                    className="mb-2.5 flex w-full items-center justify-between text-left text-xs font-semibold text-[#0F172A] hover:text-[#0E7490] dark:text-[#5BB5C0] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <span>{m.name}</span>
                    <span className="font-mono text-[10px] font-normal text-[#526270] dark:text-[#8FA3AD]">
                      {cursor.year}
                    </span>
                  </button>
                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {WEEKDAY_INITIALS.map((w, idx) => (
                      <span
                        key={idx}
                        className="text-center font-mono text-[9px] font-medium text-[#526270] dark:text-[#8FA3AD]"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {m.cells.map((cell, idx) => {
                      if (!cell) {
                        return <span key={`blank-${idx}`} className="h-7" />;
                      }
                      const dayEntries = entriesByDate.get(cell.dateStr) ?? [];
                      const isToday = Boolean(todayStr) && cell.dateStr === todayStr;
                      const hasEvents = dayEntries.length > 0;
                      const uniqueDots = Array.from(
                        new Set(dayEntries.map(getEntryDotColor))
                      ).slice(0, 3);
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          title={
                            hasEvents
                              ? dayEntries
                                  .map((e) =>
                                    e.kind === "milestone"
                                      ? e.milestone.title
                                      : `Meeting: ${e.meeting.title}`
                                  )
                                  .join(", ")
                              : cell.dateStr
                          }
                          onClick={() => {
                            playClick();
                            if (dayEntries.length === 1) {
                              openEntry(dayEntries[0]);
                            } else if (dayEntries.length > 1) {
                              setManualCursor({
                                year: cursor.year,
                                month: m.monthIndex,
                                day: cell.dayNum,
                              });
                              setView("week");
                            } else {
                              setManualCursor({
                                year: cursor.year,
                                month: m.monthIndex,
                                day: cell.dayNum,
                              });
                              setView("month");
                            }
                          }}
                          className={`relative flex h-7 flex-col items-center justify-center rounded-md text-[10px] font-mono transition-colors cursor-pointer ${
                            isToday
                              ? "bg-[#0E7490] text-white font-semibold shadow-sm dark:bg-[#5BB5C0] dark:text-[#050809]"
                              : hasEvents
                              ? "bg-[#EEF3F5] text-[#0F172A] font-semibold border border-[#DCE3E7] hover:border-[#0E7490]/50 dark:bg-[#111B1F] dark:text-[#F1F5F9] dark:border-[#182A30] dark:hover:border-[#5BB5C0]/50"
                              : "text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#F1F5F9] dark:hover:bg-[#111B1F]"
                          }`}
                        >
                          <span className="leading-none">{cell.dayNum}</span>
                          {hasEvents && (
                            <span className="mt-0.5 flex items-center gap-0.5">
                              {uniqueDots.map((dotClass, dotIdx) => (
                                <span
                                  key={dotIdx}
                                  className={`h-1 w-1 rounded-full ${
                                    isToday ? "bg-white dark:bg-[#050809]" : dotClass
                                  }`}
                                />
                              ))}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Month View (horizontally scrollable on narrow mobile screens) */}
          {view === "month" && (
            <div className="space-y-1.5">
              <div className="overflow-x-auto rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] dark:border-[#182A30] dark:bg-[#0B1114]">
                <div className="min-w-[640px]">
                  <div className="grid grid-cols-7 border-b border-[#DCE3E7] bg-[#EEF3F5]/75 dark:border-[#182A30] dark:bg-[#111B1F]">
                    {WEEKDAYS.map((day) => (
                      <div
                        key={day}
                        className="px-2 py-2 text-center font-mono text-[10px] font-medium uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]"
                      >
                        {day}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7">
                    {monthCells.map((cell, idx) => {
                      const dayEntries = entriesByDate.get(cell.dateStr) ?? [];
                      const isToday =
                        Boolean(todayStr) && cell.dateStr === todayStr;
                      const hasEvents = dayEntries.length > 0;
                      return (
                        <div
                          key={`${cell.dateStr}-${idx}`}
                          className={`min-h-[104px] border-b border-r border-[#DCE3E7] dark:border-[#182A30] p-1.5 transition-colors [&:nth-child(7n)]:border-r-0 ${
                            cell.inMonth
                              ? "bg-[#FFFFFF] dark:bg-[#0B1114]"
                              : "bg-[#F6F8F9] opacity-65 dark:bg-[#050809] dark:opacity-55"
                          } ${
                            isToday
                              ? "ring-1 ring-inset ring-[#0E7490] bg-[#0E7490]/5 dark:ring-[#5BB5C0]/70 dark:bg-[#5BB5C0]/10"
                              : ""
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between px-0.5">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] ${
                                isToday
                                  ? "bg-[#0E7490] font-semibold text-white shadow-sm dark:bg-[#5BB5C0] dark:text-[#050809]"
                                  : hasEvents
                                  ? "bg-[#0E7490]/10 text-[#0E7490] font-semibold border border-[#0E7490]/30 dark:bg-[#5BB5C0]/15 dark:text-[#5BB5C0] dark:border-[#5BB5C0]/35"
                                  : "text-[#526270] dark:text-[#8FA3AD]"
                              }`}
                            >
                              {cell.dayNum}
                            </span>
                            {dayEntries.length > 3 && (
                              <span className="font-mono text-[9px] text-[#526270] dark:text-[#8FA3AD]">
                                {dayEntries.length}
                              </span>
                            )}
                          </div>
                          <div className="space-y-1">
                            {dayEntries.map((entry) => (
                              <button
                                key={entry.key}
                                type="button"
                                onClick={() => openEntry(entry)}
                                title={
                                  entry.kind === "milestone"
                                    ? entry.milestone.title
                                    : `${entry.meeting.timeIST ? `${entry.meeting.timeIST} IST · ` : ""}${entry.meeting.title}`
                                }
                                className={`flex w-full items-center gap-1 rounded border px-1.5 py-1 text-left text-[10px] font-medium transition-colors cursor-pointer ${getEntryChipClass(
                                  entry
                                )}`}
                              >
                                {entry.kind === "meeting" ? (
                                  <Video className="h-2.5 w-2.5 shrink-0 opacity-85" />
                                ) : (
                                  <span
                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${getEntryDotColor(
                                      entry
                                    )}`}
                                  />
                                )}
                                <span className="truncate">
                                  {entry.kind === "meeting"
                                    ? `${entry.meeting.timeIST ? `${entry.meeting.timeIST} ` : ""}${entry.meeting.title}`
                                    : entry.milestone.title}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <p className="text-[10px] font-mono text-[#526270]/80 dark:text-[#8FA3AD]/80 sm:hidden">
                Swipe horizontally to view full week columns.
              </p>
            </div>
          )}

          {/* Week View */}
          {view === "week" && (
            <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
              {weekCells.map((cell) => {
                const dayEntries = entriesByDate.get(cell.dateStr) ?? [];
                const isToday = Boolean(todayStr) && cell.dateStr === todayStr;
                return (
                  <div
                    key={cell.dateStr}
                    className={`min-h-[150px] lg:min-h-[188px] rounded-xl border p-2.5 space-y-2 ${
                      isToday
                        ? "border-[#0E7490] bg-[#0E7490]/5 dark:border-[#5BB5C0]/70 dark:bg-[#5BB5C0]/10"
                        : "border-[#DCE3E7] bg-[#FFFFFF] dark:border-[#182A30] dark:bg-[#0B1114]"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[#DCE3E7] dark:border-[#182A30] pb-1.5">
                      <span className="font-mono text-[10px] uppercase text-[#526270] dark:text-[#8FA3AD]">
                        {cell.weekday} · {cell.monthShort}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                          isToday
                            ? "bg-[#0E7490] text-white shadow-sm dark:bg-[#5BB5C0] dark:text-[#050809]"
                            : "text-[#0F172A] dark:text-[#F1F5F9]"
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {dayEntries.map((entry) => (
                        <button
                          key={entry.key}
                          type="button"
                          onClick={() => openEntry(entry)}
                          className={`flex w-full items-start gap-1.5 rounded-lg border p-2 text-left text-[11px] font-medium transition-colors cursor-pointer ${getEntryChipClass(
                            entry
                          )}`}
                        >
                          {entry.kind === "meeting" ? (
                            <Video className="mt-0.5 h-3 w-3 shrink-0 opacity-85" />
                          ) : (
                            <span
                              className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${getEntryDotColor(
                                entry
                              )}`}
                            />
                          )}
                          <span className="min-w-0 break-words leading-snug">
                            {entry.kind === "meeting" ? (
                              <>
                                {entry.meeting.timeIST && (
                                  <span className="block font-mono text-[9px] opacity-80">
                                    {entry.meeting.timeIST} IST
                                  </span>
                                )}
                                {entry.meeting.title}
                              </>
                            ) : (
                              entry.milestone.title
                            )}
                          </span>
                        </button>
                      ))}
                      {dayEntries.length === 0 && (
                        <p className="pt-4 text-center text-[10px] text-[#526270]/60 dark:text-[#8FA3AD]/50">
                          —
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Agenda View */}
          {view === "agenda" && (
            <div className="divide-y divide-[#DCE3E7] rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] dark:divide-[#182A30] dark:border-[#182A30] dark:bg-[#0B1114]">
              {agendaEntries.length === 0 ? (
                <p className="p-8 text-center text-xs text-[#526270] dark:text-[#8FA3AD]">
                  No milestones or meetings scheduled yet.
                </p>
              ) : (
                agendaEntries.map(({ dateKey, entry }) => {
                  if (entry.kind === "meeting") {
                    const meeting = entry.meeting;
                    const days = dateKey
                      ? getDaysRemainingIST({
                          isAllDay: true,
                          dateOnly: dateKey,
                          nowMs,
                        })
                      : null;
                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => openEntry(entry)}
                        className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between p-4 text-left transition-colors cursor-pointer hover:bg-[#EEF3F5] dark:hover:bg-[#111B1F]"
                      >
                        <div className="min-w-0 space-y-1">
                          <p
                            className={`flex items-center gap-1.5 text-xs font-medium ${
                              meeting.status !== "scheduled"
                                ? "line-through text-[#526270]/75 dark:text-[#8FA3AD]/65"
                                : "text-[#0F172A] dark:text-[#F1F5F9]"
                            }`}
                          >
                            <Video className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                            <span className="truncate">{meeting.title}</span>
                          </p>
                          <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                            Team Meeting ·{" "}
                            <span className="font-mono">
                              {formatDateOnly(meeting.dateOnly)}
                              {meeting.timeIST ? ` · ${meeting.timeIST} IST` : ""}
                            </span>
                          </p>
                        </div>
                        <Badge tone={getMeetingTone(meeting.status, days)}>
                          {meeting.status === "scheduled"
                            ? formatCountdownLabel(days)
                            : meeting.status}
                        </Badge>
                      </button>
                    );
                  }

                  const ms = entry.milestone;
                  const isTeam = ms.hackathonId.startsWith("team-");
                  const hack = !isTeam
                    ? hackathons.find((h) => h.id === ms.hackathonId)
                    : undefined;
                  const team = isTeam
                    ? teams.find((t) => t.id === ms.hackathonId)
                    : undefined;
                  const days = dateKey
                    ? getDaysRemainingIST({
                        isAllDay: ms.isAllDay,
                        dateOnly: dateKey,
                        dueAt: ms.dueAt,
                        nowMs,
                      })
                    : null;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => openEntry(entry)}
                      className={`flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between p-4 text-left transition-colors cursor-pointer hover:bg-[#EEF3F5] dark:hover:bg-[#111B1F] ${
                        entry.isOverdue
                          ? "border-l-2 border-l-rose-500 dark:border-l-rose-400"
                          : ""
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <p
                          className={`flex items-center gap-1.5 text-xs font-medium ${
                            ms.status !== "pending"
                              ? "line-through text-[#526270]/75 dark:text-[#8FA3AD]/65"
                              : "text-[#0F172A] dark:text-[#F1F5F9]"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${getEntryDotColor(
                              entry
                            )}`}
                          />
                          <span className="truncate">{ms.title}</span>
                        </p>
                        <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                          {isTeam
                            ? team?.name ?? "Team Deadline"
                            : hack?.name ?? "Hackathon Milestone"}{" "}
                          ·{" "}
                          <span className="font-mono">
                            {ms.isAllDay
                              ? formatDateOnly(ms.dateOnly)
                              : `${formatISTDateTime(ms.dueAt)} IST`}
                          </span>
                        </p>
                      </div>
                      <Badge tone={getMilestoneTone(ms.status, days)}>
                        {ms.status === "pending"
                          ? formatCountdownLabel(days)
                          : ms.status}
                      </Badge>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Milestone Quick-View Modal */}
      <Modal
        open={Boolean(selectedMilestone)}
        onClose={() => setSelected(null)}
        title={selectedMilestone?.title ?? "Milestone"}
        subtitle={
          isSelectedTeamMilestone
            ? selectedTeam?.name ?? "Team Deadline"
            : selectedHackathon?.name ?? "Hackathon Milestone"
        }
      >
        {selectedMilestone && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={getMilestoneTone(
                  selectedMilestone.status,
                  selectedMilestoneDays
                )}
              >
                {selectedMilestone.status === "pending"
                  ? formatCountdownLabel(selectedMilestoneDays)
                  : selectedMilestone.status}
              </Badge>
              {isSelectedTeamMilestone && (
                <Badge tone="neutral">
                  <Users className="h-3 w-3" />
                  Team Deadline
                </Badge>
              )}
              <span className="font-mono text-xs text-[#526270] dark:text-[#8FA3AD]">
                {selectedMilestone.isAllDay
                  ? formatDateOnly(selectedMilestone.dateOnly)
                  : `${formatISTDateTime(selectedMilestone.dueAt)} IST`}
              </span>
            </div>

            {selectedMilestone.description && (
              <p className="text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                {selectedMilestone.description}
              </p>
            )}

            {selectedOwner && (
              <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                Assigned to{" "}
                <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  {selectedOwner.displayName}
                </span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DCE3E7] dark:border-[#182A30]">
              <div className="flex flex-wrap items-center gap-2">
                <TactileStampButton
                  stamped={selectedMilestone.status === "completed"}
                  label="Mark Completed"
                  stampedLabel="Completed"
                  onStamp={() => {
                    const nextStatus =
                      selectedMilestone.status === "completed"
                        ? "pending"
                        : "completed";
                    updateMilestoneStatus(selectedMilestone.id, nextStatus);
                  }}
                />
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    deleteMilestone(selectedMilestone.id);
                    setSelected(null);
                  }}
                  aria-label="Delete milestone"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
              {isSelectedTeamMilestone ? (
                <Link href="/team">
                  <Button size="sm" variant="primary">
                    View Team
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              ) : (
                selectedHackathon && (
                  <Link href={`/hackathons/${selectedHackathon.id}`}>
                    <Button size="sm" variant="primary">
                      View Hackathon
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                )
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Meeting Quick-View Modal */}
      <Modal
        open={Boolean(selectedMeeting)}
        onClose={() => setSelected(null)}
        title={selectedMeeting?.title ?? "Meeting"}
        subtitle="Team Meeting"
      >
        {selectedMeeting && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={getMeetingTone(
                  selectedMeeting.status,
                  selectedMeetingDays
                )}
              >
                {selectedMeeting.status === "scheduled"
                  ? formatCountdownLabel(selectedMeetingDays)
                  : selectedMeeting.status}
              </Badge>
              <span className="font-mono text-xs text-[#526270] dark:text-[#8FA3AD]">
                {formatDateOnly(selectedMeeting.dateOnly)}
                {selectedMeeting.timeIST
                  ? ` · ${selectedMeeting.timeIST} IST`
                  : ""}
              </span>
            </div>

            {selectedMeeting.attendees.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#526270] dark:text-[#8FA3AD]">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>{selectedMeeting.attendees.join(", ")}</span>
              </div>
            )}

            {selectedMeeting.agenda && (
              <div className="rounded-lg border border-[#DCE3E7] bg-[#F6F8F9] p-3 dark:border-[#182A30] dark:bg-[#050809]">
                <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Agenda
                </p>
                <p className="text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                  {selectedMeeting.agenda}
                </p>
              </div>
            )}

            {selectedMeeting.summary && (
              <div className="rounded-lg border border-[#DCE3E7] bg-[#F6F8F9] p-3 dark:border-[#182A30] dark:bg-[#050809]">
                <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                  Summary
                </p>
                <p className="text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                  {selectedMeeting.summary}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DCE3E7] dark:border-[#182A30]">
              <TactileStampButton
                stamped={selectedMeeting.status === "completed"}
                label="Mark Completed"
                stampedLabel="Completed"
                onStamp={() => {
                  const nextStatus =
                    selectedMeeting.status === "completed"
                      ? "scheduled"
                      : "completed";
                  updateMeeting(selectedMeeting.id, { status: nextStatus });
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                {selectedMeetUrl && (
                  <a
                    href={selectedMeetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button size="sm" variant="secondary">
                      Join Meet
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                )}
                <Link href="/meetings">
                  <Button size="sm" variant="primary">
                    View Meetings
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </HudFrame>
  );
}
