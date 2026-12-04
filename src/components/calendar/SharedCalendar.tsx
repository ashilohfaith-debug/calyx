"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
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
import { useCalyx } from "@/lib/store/calyx-store";
import type { Milestone } from "@/types/calyx";

type CalendarView = "month" | "week" | "agenda";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
  const { milestones, hackathons, members, nowMs, updateMilestoneStatus } =
    useCalyx();
  const [view, setView] = useState<CalendarView>("month");
  const [selected, setSelected] = useState<Milestone | null>(null);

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

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(cursor.year, cursor.month, 1, 12)));

  const navigate = (dir: -1 | 1) => {
    if (view === "week") {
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
    const [y, m, d] = todayStr.split("-").map(Number);
    setCursor({ year: y, month: m - 1, day: d });
  };

  const selectedHackathon = selected
    ? hackathons.find((h) => h.id === selected.hackathonId)
    : undefined;
  const selectedOwner = selected
    ? members.find((m) => m.id === selected.assignedMemberId)
    : undefined;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-[#27272A] bg-[#17171A] p-0.5">
            <button
              onClick={() => navigate(-1)}
              aria-label="Previous"
              className="rounded-md p-1.5 text-zinc-400 hover:bg-[#222226] hover:text-zinc-100 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={goToday}
              className="px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:text-white cursor-pointer"
            >
              Today
            </button>
            <button
              onClick={() => navigate(1)}
              aria-label="Next"
              className="rounded-md p-1.5 text-zinc-400 hover:bg-[#222226] hover:text-zinc-100 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-100 ml-1">
            {monthLabel}
          </h2>
        </div>

        <div className="inline-flex items-center rounded-lg border border-[#27272A] bg-[#17171A] p-0.5 self-start sm:self-auto">
          {(["month", "week", "agenda"] as CalendarView[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                view === v
                  ? "bg-amber-500 text-zinc-950 font-semibold"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Month View */}
      {view === "month" && (
        <div className="overflow-hidden rounded-xl border border-[#222226] bg-[#0E0E10]">
          <div className="grid grid-cols-7 border-b border-[#222226] bg-[#141417]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2 py-2 text-center font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthCells.map((cell, idx) => {
              const dayEvents = eventsByDate.get(cell.dateStr) ?? [];
              const isToday = cell.dateStr === todayStr;
              return (
                <div
                  key={`${cell.dateStr}-${idx}`}
                  className={`min-h-[96px] border-b border-r border-[#1E1E22] p-1.5 transition-colors ${
                    cell.inMonth ? "bg-[#111113]" : "bg-[#0C0C0E] opacity-50"
                  } ${isToday ? "ring-1 ring-inset ring-amber-500/50 bg-amber-500/[0.03]" : ""}`}
                >
                  <div className="mb-1 flex items-center justify-between px-1">
                    <span
                      className={`font-mono text-[11px] ${
                        isToday
                          ? "font-semibold text-amber-400"
                          : "text-zinc-400"
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayEvents.map((ms) => (
                      <button
                        key={ms.id}
                        onClick={() => setSelected(ms)}
                        className={`w-full truncate rounded px-1.5 py-1 text-left text-[10px] font-medium transition-colors cursor-pointer ${
                          ms.status === "completed"
                            ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 line-through"
                            : ms.status === "cancelled"
                            ? "bg-zinc-800/60 text-zinc-500 line-through"
                            : "bg-amber-500/15 text-amber-200 border border-amber-500/25 hover:bg-amber-500/25"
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
                    ? "border-amber-500/40 bg-amber-500/[0.04]"
                    : "border-[#222226] bg-[#111113]"
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#222226] pb-1.5">
                  <span className="font-mono text-[10px] uppercase text-zinc-500">
                    {cell.weekday}
                  </span>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      isToday ? "text-amber-400" : "text-zinc-300"
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {dayEvents.map((ms) => (
                    <button
                      key={ms.id}
                      onClick={() => setSelected(ms)}
                      className="w-full rounded-lg border border-amber-500/25 bg-amber-500/10 p-2 text-left text-[11px] font-medium text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                    >
                      {ms.title}
                    </button>
                  ))}
                  {dayEvents.length === 0 && (
                    <p className="pt-4 text-center text-[10px] text-zinc-600">—</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Agenda View */}
      {view === "agenda" && (
        <div className="divide-y divide-[#222226] rounded-xl border border-[#222226] bg-[#111113]">
          {agendaMilestones.map((ms) => {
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
                onClick={() => setSelected(ms)}
                className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-[#17171A] transition-colors cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <p
                    className={`text-xs font-medium ${
                      ms.status === "completed"
                        ? "line-through text-zinc-500"
                        : "text-zinc-100"
                    }`}
                  >
                    {ms.title}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {hack?.name ?? "Hackathon"} ·{" "}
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
                      ? "rose"
                      : "amber"
                  }
                >
                  {ms.status === "pending"
                    ? formatCountdownLabel(days)
                    : ms.status}
                </Badge>
              </button>
            );
          })}
        </div>
      )}

      {/* Milestone Quick-View Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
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
              <span className="font-mono text-xs text-zinc-400">
                {selected.isAllDay
                  ? formatDateOnly(selected.dateOnly)
                  : `${formatISTDateTime(selected.dueAt)} IST`}
              </span>
            </div>

            {selected.description && (
              <p className="text-xs leading-relaxed text-zinc-300">
                {selected.description}
              </p>
            )}

            {selectedOwner && (
              <p className="text-xs text-zinc-400">
                Assigned to{" "}
                <span className="font-medium text-zinc-200">
                  {selectedOwner.displayName}
                </span>
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222226]">
              {selected.status === "pending" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    updateMilestoneStatus(selected.id, "completed");
                    setSelected(null);
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Mark Completed
                </Button>
              ) : (
                <span className="text-xs text-zinc-500">
                  Status: {selected.status}
                </span>
              )}
              {selectedHackathon && (
                <Link href={`/hackathons/${selectedHackathon.id}`}>
                  <Button size="sm" variant="primary">
                    View Hackathon
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
