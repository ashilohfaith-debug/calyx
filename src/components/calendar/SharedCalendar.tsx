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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-zinc-200/90 bg-zinc-50/90 p-2.5 dark:border-[#162226] dark:bg-[#070B0C]">
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-white p-0.5 shadow-2xs dark:border-[#1B2C31] dark:bg-[#0D1518]">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Previous"
              className="rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#142226] dark:hover:text-[#9AD8E0] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-[#7EC6D0] dark:hover:bg-[#142226] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Next"
              className="rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-[#142226] dark:hover:text-[#9AD8E0] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-[#7EC6D0]">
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
                  className="rounded-xl border border-zinc-200 bg-white p-3.5 transition-colors hover:border-zinc-300 dark:border-[#162226] dark:bg-[#070B0C] dark:hover:border-[#243B42]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setCursor({ year: cursor.year, month: m.monthIndex, day: 1 });
                      setView("month");
                    }}
                    className="mb-2.5 flex w-full items-center justify-between text-left text-xs font-semibold text-zinc-900 hover:text-sky-600 dark:text-cyan-400 dark:hover:text-cyan-300 cursor-pointer"
                  >
                    <span>{m.name}</span>
                    <span className="font-mono text-[10px] font-normal text-zinc-400 dark:text-zinc-500">
                      {cursor.year}
                    </span>
                  </button>
                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {WEEKDAY_INITIALS.map((w, idx) => (
                      <span
                        key={idx}
                        className="text-center font-mono text-[9px] font-medium text-zinc-400 dark:text-zinc-500"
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
                              ? "bg-zinc-900 text-white font-semibold shadow-sm dark:bg-[#5BB5C0] dark:text-[#041013]"
                              : hasEvents
                              ? "bg-sky-50 text-sky-700 font-semibold border border-sky-200 hover:bg-sky-100 dark:bg-[#0D3840] dark:text-[#9AD8E0] dark:border-[#1B535E] dark:hover:bg-[#134E5E]"
                              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#101A1D]"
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
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-[#162226] dark:bg-[#06090A]">
              <div className="grid grid-cols-7 border-b border-zinc-200 bg-zinc-50 dark:border-[#162226] dark:bg-[#0A1012]">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="px-2 py-2 text-center font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-cyan-400/80"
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
                      className={`min-h-[96px] border-b border-r border-zinc-200 dark:border-[#121D20] p-1.5 transition-colors ${
                        cell.inMonth
                          ? "bg-white dark:bg-[#06090A]"
                          : "bg-zinc-50/80 opacity-60 dark:bg-[#040607] dark:opacity-45"
                      } ${
                        isToday
                          ? "ring-1 ring-inset ring-sky-400 bg-sky-50/40 dark:ring-cyan-400/70 dark:bg-teal-950/30"
                          : ""
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between px-1">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] ${
                            isToday
                              ? "bg-zinc-900 font-semibold text-white shadow-sm dark:bg-[#5BB5C0] dark:text-[#041013]"
                              : hasEvents
                              ? "bg-sky-50 text-sky-700 font-semibold border border-sky-200 dark:bg-[#0D3840] dark:text-[#9AD8E0] dark:border-[#1B535E]"
                              : "text-zinc-600 dark:text-zinc-400"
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
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 line-through dark:bg-[#0B2D33] dark:text-[#7EC6D0] dark:border-[#164952]"
                                : ms.status === "cancelled"
                                ? "bg-rose-50 text-rose-600 border border-rose-200 line-through dark:bg-[#131E22] dark:text-zinc-400 dark:border-[#1B2C31]"
                                : "bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 dark:bg-[#11424C] dark:text-[#CBECEF] dark:border-[#1D606D] dark:hover:bg-[#15525E]"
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
                        ? "border-sky-300 bg-sky-50/40 dark:border-cyan-400/60 dark:bg-teal-950/30"
                        : "border-zinc-200 bg-white dark:border-[#162226] dark:bg-[#070B0C]"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-zinc-200 dark:border-[#162226] pb-1.5">
                      <span className="font-mono text-[10px] uppercase text-zinc-500 dark:text-cyan-400/80">
                        {cell.weekday}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                          isToday
                            ? "bg-zinc-900 text-white shadow-sm dark:bg-[#5BB5C0] dark:text-[#041013]"
                            : "text-zinc-700 dark:text-zinc-300"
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
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 line-through dark:border-[#164952] dark:bg-[#0B2D33] dark:text-[#7EC6D0]"
                              : ms.status === "cancelled"
                              ? "border-rose-200 bg-rose-50 text-rose-600 line-through dark:border-[#1B2C31] dark:bg-[#131E22] dark:text-zinc-400"
                              : "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-teal-500/40 dark:bg-teal-600/25 dark:text-cyan-100 dark:hover:bg-teal-600/40"
                          }`}
                        >
                          {ms.title}
                        </button>
                      ))}
                      {dayEvents.length === 0 && (
                        <p className="pt-4 text-center text-[10px] text-zinc-400 dark:text-zinc-600">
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
            <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-[#162226] dark:border-[#162226] dark:bg-[#070B0C]">
              {agendaMilestones.length === 0 ? (
                <p className="p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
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
                      className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors cursor-pointer hover:bg-zinc-50 dark:hover:bg-teal-950/35"
                    >
                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-xs font-medium ${
                            ms.status === "completed"
                              ? "line-through text-zinc-400 dark:text-zinc-500"
                              : ms.status === "cancelled"
                              ? "line-through text-zinc-400 dark:text-zinc-500"
                              : "text-zinc-900 dark:text-zinc-100"
                          }`}
                        >
                          {ms.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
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
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {selected.isAllDay
                  ? formatDateOnly(selected.dateOnly)
                  : `${formatISTDateTime(selected.dueAt)} IST`}
              </span>
            </div>

            {selected.description && (
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                {selected.description}
              </p>
            )}

            {selectedOwner && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Assigned to{" "}
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {selectedOwner.displayName}
                </span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-200 dark:border-[#162226]">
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
