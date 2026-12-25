"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Trash2,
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
import type { Milestone } from "@/types/calyx";

type CalendarView = "year" | "month" | "week" | "agenda";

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

function getMilestoneDateOnly(ms: Milestone): string {
  if (ms.isAllDay && ms.dateOnly) return ms.dateOnly;
  if (ms.dueAt) return getTodayISTDateOnly(new Date(ms.dueAt));
  return ms.dateOnly ?? "2026-12-04";
}

export function SharedCalendar() {
  const {
    milestones,
    hackathons,
    members,
    nowMs,
    updateMilestoneStatus,
    deleteMilestone,
  } = useCalyx();
  const [view, setView] = useState<CalendarView>("month");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = useMemo(
    () => (selectedId ? milestones.find((m) => m.id === selectedId) ?? null : null),
    [milestones, selectedId]
  );

  const todayStr = useMemo(
    () => (nowMs ? getTodayISTDateOnly(new Date(nowMs)) : "2026-12-04"),
    [nowMs]
  );

  const [cursor, setCursor] = useState<{ year: number; month: number; day: number }>(
    () => {
      const [y, m, d] = todayStr.split("-").map(Number);
      return { year: y, month: m - 1, day: d };
    }
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, Milestone[]>();
    for (const ms of milestones) {
      const key = getMilestoneDateOnly(ms);
      const list = map.get(key) ?? [];
      list.push(ms);
      map.set(key, list);
    }
    return map;
  }, [milestones]);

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
      const dt = new Date(
        Date.UTC(cursor.year, cursor.month + 1, offset, 12)
      );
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
      };
    });
  }, [cursor]);

  const agendaMilestones = useMemo(
    () =>
      [...milestones].sort((a, b) =>
        getMilestoneDateOnly(a).localeCompare(getMilestoneDateOnly(b))
      ),
    [milestones]
  );

  const headerLabel =
    view === "year"
      ? String(cursor.year)
      : new Intl.DateTimeFormat("en-US", {
          timeZone: "UTC",
          month: "long",
          year: "numeric",
        }).format(new Date(Date.UTC(cursor.year, cursor.month, 1, 12)));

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

  const navigate = (dir: -1 | 1) => {
    playClick();
    if (view === "year") {
      setCursor((prev) => ({
        ...prev,
        year: prev.year + dir,
      }));
    } else if (view === "week") {
      const dt = new Date(
        Date.UTC(cursor.year, cursor.month, cursor.day + dir * 7, 12)
      );
      setCursor({
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth(),
        day: dt.getUTCDate(),
      });
    } else {
      const dt = new Date(Date.UTC(cursor.year, cursor.month + dir, 1, 12));
      setCursor({
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth(),
        day: 1,
      });
    }
  };

  const goToday = () => {
    playClick();
    const [y, m, d] = todayStr.split("-").map(Number);
    setCursor({ year: y, month: m - 1, day: d });
  };

  const handleViewChange = (next: CalendarView) => {
    playClick();
    setView(next);
  };

  const selectedHackathon = selected
    ? hackathons.find((h) => h.id === selected.hackathonId)
    : undefined;
  const selectedOwner = selected
    ? members.find((m) => m.id === selected.assignedMemberId)
    : undefined;

  return (
    <HudFrame label="IST SCHEDULE" className="mt-2 p-4 sm:p-5 space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#DCE3E7] bg-[#EEF3F5]/75 p-2.5 dark:border-[#182A30] dark:bg-[#0B1114]">
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] p-0.5 shadow-2xs dark:border-[#182A30] dark:bg-[#111B1F]">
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
          <h2 className="text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {headerLabel}
          </h2>
        </div>

        <AnimatedTabs
          layoutId="calendar-view-tabs"
          items={VIEW_TABS}
          value={view}
          onChange={handleViewChange}
          className="self-start sm:self-auto"
        />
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
                      setCursor({ year: cursor.year, month: m.monthIndex, day: 1 });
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
                        return <span key={`blank-${idx}`} className="h-6" />;
                      }
                      const dayEvents = eventsByDate.get(cell.dateStr) ?? [];
                      const isToday = cell.dateStr === todayStr;
                      const hasEvents = dayEvents.length > 0;
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          title={
                            hasEvents
                              ? dayEvents.map((e) => e.title).join(", ")
                              : cell.dateStr
                          }
                          onClick={() => {
                            playClick();
                            if (hasEvents) {
                              setSelectedId(dayEvents[0].id);
                            } else {
                              setCursor({
                                year: cursor.year,
                                month: m.monthIndex,
                                day: cell.dayNum,
                              });
                              setView("month");
                            }
                          }}
                          className={`relative flex h-6 items-center justify-center rounded-full text-[10px] font-mono transition-colors cursor-pointer ${
                            isToday
                              ? "bg-[#0E7490] text-white font-semibold shadow-sm dark:bg-[#5BB5C0] dark:text-[#050809]"
                              : hasEvents
                              ? "bg-[#0E7490]/10 text-[#0E7490] font-semibold border border-[#0E7490]/30 hover:bg-[#0E7490]/20 dark:bg-[#5BB5C0]/15 dark:text-[#5BB5C0] dark:border-[#5BB5C0]/35 dark:hover:bg-[#5BB5C0]/25"
                              : "text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#F1F5F9] dark:hover:bg-[#111B1F]"
                          }`}
                        >
                          {cell.dayNum}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Month View */}
          {view === "month" && (
            <div className="overflow-hidden rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] dark:border-[#182A30] dark:bg-[#0B1114]">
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
                  const dayEvents = eventsByDate.get(cell.dateStr) ?? [];
                  const isToday = cell.dateStr === todayStr;
                  const hasEvents = dayEvents.length > 0;
                  return (
                    <div
                      key={`${cell.dateStr}-${idx}`}
                      className={`min-h-[96px] border-b border-r border-[#DCE3E7] dark:border-[#182A30] p-1.5 transition-colors ${
                        cell.inMonth
                          ? "bg-[#FFFFFF] dark:bg-[#0B1114]"
                          : "bg-[#F6F8F9] opacity-65 dark:bg-[#050809] dark:opacity-55"
                      } ${
                        isToday
                          ? "ring-1 ring-inset ring-[#0E7490] bg-[#0E7490]/5 dark:ring-[#5BB5C0]/70 dark:bg-[#5BB5C0]/10"
                          : ""
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between px-1">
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
                      </div>
                      <div className="space-y-1">
                        {dayEvents.map((ms) => (
                          <button
                            key={ms.id}
                            type="button"
                            onClick={() => {
                              playClick();
                              setSelectedId(ms.id);
                            }}
                            className={`w-full truncate rounded px-1.5 py-1 text-left text-[10px] font-medium transition-colors cursor-pointer ${
                              ms.status === "completed"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 line-through dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25"
                                : ms.status === "cancelled"
                                ? "bg-rose-50 text-rose-700 border border-rose-200 line-through dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/25"
                                : "bg-[#0E7490]/10 text-[#0E7490] border border-[#0E7490]/25 hover:bg-[#0E7490]/20 dark:bg-[#5BB5C0]/15 dark:text-[#F1F5F9] dark:border-[#5BB5C0]/35 dark:hover:bg-[#5BB5C0]/25"
                            }`}
                          >
                            {ms.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Week View */}
          {view === "week" && (
            <div className="grid gap-2 sm:grid-cols-7">
              {weekCells.map((cell) => {
                const dayEvents = eventsByDate.get(cell.dateStr) ?? [];
                const isToday = cell.dateStr === todayStr;
                return (
                  <div
                    key={cell.dateStr}
                    className={`min-h-[180px] rounded-xl border p-2.5 space-y-2 ${
                      isToday
                        ? "border-[#0E7490] bg-[#0E7490]/5 dark:border-[#5BB5C0]/70 dark:bg-[#5BB5C0]/10"
                        : "border-[#DCE3E7] bg-[#FFFFFF] dark:border-[#182A30] dark:bg-[#0B1114]"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[#DCE3E7] dark:border-[#182A30] pb-1.5">
                      <span className="font-mono text-[10px] uppercase text-[#526270] dark:text-[#8FA3AD]">
                        {cell.weekday}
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
                      {dayEvents.map((ms) => (
                        <button
                          key={ms.id}
                          type="button"
                          onClick={() => {
                            playClick();
                            setSelectedId(ms.id);
                          }}
                          className={`w-full rounded-lg border p-2 text-left text-[11px] font-medium transition-colors cursor-pointer ${
                            ms.status === "completed"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 line-through dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
                              : ms.status === "cancelled"
                              ? "border-rose-200 bg-rose-50 text-rose-700 line-through dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
                              : "border-[#0E7490]/25 bg-[#0E7490]/10 text-[#0E7490] hover:bg-[#0E7490]/20 dark:border-[#5BB5C0]/35 dark:bg-[#5BB5C0]/15 dark:text-[#F1F5F9] dark:hover:bg-[#5BB5C0]/25"
                          }`}
                        >
                          {ms.title}
                        </button>
                      ))}
                      {dayEvents.length === 0 && (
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
              {agendaMilestones.length === 0 ? (
                <p className="p-8 text-center text-xs text-[#526270] dark:text-[#8FA3AD]">
                  No milestones scheduled yet.
                </p>
              ) : (
                agendaMilestones.map((ms) => {
                  const hack = hackathons.find((h) => h.id === ms.hackathonId);
                  const days = getDaysRemainingIST({
                    isAllDay: ms.isAllDay,
                    dateOnly: ms.dateOnly,
                    dueAt: ms.dueAt,
                    nowMs,
                  });
                  return (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        setSelectedId(ms.id);
                      }}
                      className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors cursor-pointer hover:bg-[#EEF3F5] dark:hover:bg-[#111B1F]"
                    >
                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-xs font-medium ${
                            ms.status === "completed"
                              ? "line-through text-[#526270]/70 dark:text-[#8FA3AD]/60"
                              : ms.status === "cancelled"
                              ? "line-through text-[#526270]/70 dark:text-[#8FA3AD]/60"
                              : "text-[#0F172A] dark:text-[#F1F5F9]"
                          }`}
                        >
                          {ms.title}
                        </p>
                        <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                          {hack?.name ?? "Team Deadline"} ·{" "}
                          <span className="font-mono">
                            {ms.isAllDay
                              ? formatDateOnly(ms.dateOnly)
                              : `${formatISTDateTime(ms.dueAt)} IST`}
                          </span>
                        </p>
                      </div>
                      <Badge
                        tone={
                          ms.status === "completed"
                            ? "emerald"
                            : ms.status === "cancelled"
                            ? "neutral"
                            : "sky"
                        }
                      >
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
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.title ?? "Milestone"}
        subtitle={selectedHackathon?.name ?? "Hackathon Milestone"}
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  selected.status === "completed"
                    ? "emerald"
                    : selected.status === "cancelled"
                    ? "rose"
                    : "amber"
                }
              >
                {selected.status === "pending"
                  ? formatCountdownLabel(
                      getDaysRemainingIST({
                        isAllDay: selected.isAllDay,
                        dateOnly: selected.dateOnly,
                        dueAt: selected.dueAt,
                        nowMs,
                      })
                    )
                  : selected.status}
              </Badge>
              <span className="font-mono text-xs text-[#526270] dark:text-[#8FA3AD]">
                {selected.isAllDay
                  ? formatDateOnly(selected.dateOnly)
                  : `${formatISTDateTime(selected.dueAt)} IST`}
              </span>
            </div>

            {selected.description && (
              <p className="text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                {selected.description}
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
              <div className="flex items-center gap-2">
                <TactileStampButton
                  stamped={selected.status === "completed"}
                  label="Mark Completed"
                  stampedLabel="Completed"
                  onStamp={() => {
                    const nextStatus =
                      selected.status === "completed" ? "pending" : "completed";
                    updateMilestoneStatus(selected.id, nextStatus);
                  }}
                />
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    playClick();
                    deleteMilestone(selected.id);
                    setSelectedId(null);
                  }}
                  aria-label="Delete milestone"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
              {selectedHackathon && (
                <Link href={`/hackathons/${selectedHackathon.id}`}>
                  <Button size="sm" variant="primary" onClick={() => playClick()}>
                    View Hackathon
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </Modal>
    </HudFrame>
  );
}
