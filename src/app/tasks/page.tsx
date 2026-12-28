"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ListTodo,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, getPriorityTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import {
  formatCountdownLabel,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { playClick, playStamp } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority, TaskStatus } from "@/types/calyx";

const COLUMNS: { status: TaskStatus; dot: string }[] = [
  { status: "To Do", dot: "bg-[#526270] dark:bg-[#8FA3AD]" },
  { status: "In Progress", dot: "bg-[#0E7490] dark:bg-[#5BB5C0]" },
  { status: "Completed", dot: "bg-emerald-500" },
];
const PRIORITIES: TaskPriority[] = ["Low", "Medium", "High", "Urgent"];

const INPUT_CLASS =
  "w-full rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#526270]/70 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/15 dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/65 dark:focus:border-[#5BB5C0] dark:focus:ring-[#5BB5C0]/20 [color-scheme:light] dark:[color-scheme:dark]";

function getPrevStatus(col: TaskStatus): TaskStatus | null {
  if (col === "In Progress") return "To Do";
  if (col === "Completed") return "In Progress";
  return null;
}

function getNextStatus(col: TaskStatus): TaskStatus | null {
  if (col === "To Do") return "In Progress";
  if (col === "In Progress") return "Completed";
  return null;
}

export default function TasksPage() {
  const {
    tasks,
    hackathons,
    members,
    nowMs,
    addTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    updateTaskPriority,
  } = useCalyx();

  const [assigneeFilter, setAssigneeFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"All" | TaskPriority>(
    "All"
  );
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hackathonId, setHackathonId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDateOnly, setDueDateOnly] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");

  const effectiveAssigneeFilter = useMemo(() => {
    if (assigneeFilter === "All") return "All";
    return members.some((m) => m.id === assigneeFilter)
      ? assigneeFilter
      : "All";
  }, [assigneeFilter, members]);

  const isTaskOverdue = useMemo(() => {
    return (t: Task) => {
      if (t.status === "Completed" || !t.dueDateOnly) return false;
      const days = getDaysRemainingIST({
        isAllDay: true,
        dateOnly: t.dueDateOnly,
        nowMs,
      });
      return days !== null && days < 0;
    };
  }, [nowMs]);

  const memberScopedTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          effectiveAssigneeFilter === "All" ||
          t.assignedTo === effectiveAssigneeFilter
      ),
    [tasks, effectiveAssigneeFilter]
  );

  const totalOverdueCount = useMemo(
    () => memberScopedTasks.filter(isTaskOverdue).length,
    [memberScopedTasks, isTaskOverdue]
  );

  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memberScopedTasks.filter((t) => {
      if (priorityFilter !== "All" && t.priority !== priorityFilter) {
        return false;
      }
      if (overdueOnly && !isTaskOverdue(t)) {
        return false;
      }
      if (!q) return true;
      const hack = hackathons.find((h) => h.id === t.hackathonId);
      const owner = members.find((m) => m.id === t.assignedTo);
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (hack?.name.toLowerCase().includes(q) ?? false) ||
        (owner?.displayName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    memberScopedTasks,
    query,
    priorityFilter,
    overdueOnly,
    isTaskOverdue,
    hackathons,
    members,
  ]);

  const hasActiveFilters = Boolean(
    query.trim() ||
      priorityFilter !== "All" ||
      overdueOnly ||
      effectiveAssigneeFilter !== "All"
  );

  const progressTotal = visibleTasks.length;
  const progressDone = useMemo(
    () => visibleTasks.filter((t) => t.status === "Completed").length,
    [visibleTasks]
  );
  const progressPct =
    progressTotal > 0 ? Math.round((progressDone / progressTotal) * 100) : 0;

  const openCreate = () => {
    playClick();
    setEditing(null);
    setTitle("");
    setDescription("");
    setHackathonId("");
    setAssignedTo(
      effectiveAssigneeFilter !== "All" ? effectiveAssigneeFilter : ""
    );
    setDueDateOnly("");
    setPriority("Medium");
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
    playClick();
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description);
    setHackathonId(t.hackathonId ?? "");
    setAssignedTo(t.assignedTo ?? "");
    setDueDateOnly(t.dueDateOnly ?? "");
    setPriority(t.priority);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateTask(editing.id, {
        title: title.trim(),
        description: description.trim(),
        hackathonId: hackathonId || undefined,
        assignedTo: assignedTo || undefined,
        dueDateOnly: dueDateOnly || undefined,
        priority,
      });
    } else {
      addTask({
        title: title.trim(),
        description: description.trim(),
        hackathonId: hackathonId || undefined,
        assignedTo: assignedTo || undefined,
        dueDateOnly: dueDateOnly || undefined,
        status: "To Do",
        priority,
      });
    }
    playClick();
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    playClick();
    deleteTask(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleMoveStatus = (taskId: string, status: TaskStatus) => {
    if (status === "Completed") {
      playStamp();
    } else {
      playClick();
    }
    updateTaskStatus(taskId, status);
  };

  const cyclePriority = (task: Task) => {
    playClick();
    const idx = PRIORITIES.indexOf(task.priority);
    const next = PRIORITIES[(idx + 1) % PRIORITIES.length];
    updateTaskPriority(task.id, next);
  };

  const resetFilters = () => {
    playClick();
    setAssigneeFilter("All");
    setQuery("");
    setPriorityFilter("All");
    setOverdueOnly(false);
  };

  return (
    <AppShell
      title="Tasks"
      subtitle="Live Kanban board synced across Kevin, Leela, and Shiloh."
      actions={
        <Button variant="primary" size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          New Task
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Completion Progress Strip */}
        <div className="rounded-2xl border border-[#DCE3E7] bg-[#FFFFFF] p-4 dark:border-[#182A30] dark:bg-[#0B1114]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                {progressDone} / {progressTotal} completed
              </span>
              {hasActiveFilters && tasks.length > 0 && (
                <span className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                  in current view
                </span>
              )}
              {totalOverdueCount > 0 && (
                <Badge tone="rose">
                  <AlertCircle className="h-3 w-3" />
                  {totalOverdueCount} overdue
                </Badge>
              )}
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#0E7490] dark:text-[#5BB5C0]">
              {progressPct}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F5] dark:bg-[#111B1F]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              className={cn(
                "h-full rounded-full transition-colors",
                progressTotal > 0 && progressPct === 100
                  ? "bg-emerald-500"
                  : "bg-[#0E7490] dark:bg-[#5BB5C0]"
              )}
            />
          </div>
        </div>

        {/* Filter Bar: Member Tabs + Search / Overdue / Priority */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="overflow-x-auto pb-1 xl:pb-0">
            <AnimatedTabs
              layoutId="tasks-member-tab"
              value={effectiveAssigneeFilter}
              onChange={(next) => {
                playClick();
                setAssigneeFilter(next);
              }}
              items={[
                { value: "All", label: "All Members", count: tasks.length },
                ...members.map((m) => ({
                  value: m.id,
                  label: m.displayName,
                  count: tasks.filter((t) => t.assignedTo === m.id).length,
                })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px] sm:flex-none sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#526270] dark:text-[#8FA3AD]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className={cn(INPUT_CLASS, "h-8 pl-8 pr-7 py-0")}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#526270] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => {
                playClick();
                setPriorityFilter(e.target.value as "All" | TaskPriority);
              }}
              aria-label="Filter by priority"
              className="h-8 rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] px-2.5 text-xs text-[#0F172A] focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#F1F5F9] dark:focus:border-[#5BB5C0] [color-scheme:light] dark:[color-scheme:dark] cursor-pointer"
            >
              <option value="All">All priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                playClick();
                setOverdueOnly((v) => !v);
              }}
              aria-pressed={overdueOnly}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer",
                overdueOnly
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300"
                  : "border-[#DCE3E7] bg-[#FFFFFF] text-[#526270] hover:border-[#0E7490]/40 hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#8FA3AD] dark:hover:border-[#5BB5C0]/40 dark:hover:text-[#F1F5F9]"
              )}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              Overdue
              <span className="font-mono text-[10px] opacity-80">
                {totalOverdueCount}
              </span>
            </button>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3 w-3" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Empty filtered state across board */}
        {tasks.length === 0 ? (
          <EmptyState
            icon={ListTodo}
            title="No tasks yet"
            description="Create a task to start tracking work across the team."
            action={
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" />
                New Task
              </Button>
            }
          />
        ) : visibleTasks.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No tasks match your filters"
            description="Try adjusting your search query, priority, overdue toggle, or member filter."
            action={
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Filters
              </Button>
            }
          />
        ) : (
          /* 3-Column Dual-Theme Animated Kanban */
          <div className="grid gap-4 lg:grid-cols-3">
            {COLUMNS.map(({ status: col, dot }) => {
              const colTasks = visibleTasks.filter((t) => t.status === col);
              return (
                <div
                  key={col}
                  className="min-w-0 rounded-2xl border border-[#DCE3E7] bg-[#EEF3F5]/65 p-3.5 space-y-3 dark:border-[#182A30] dark:bg-[#0B1114]/80"
                >
                  <div className="flex items-center justify-between px-1">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                      <span className={`h-2 w-2 rounded-full ${dot}`} />
                      {col}
                    </span>
                    <span className="rounded-md border border-[#DCE3E7] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 min-h-[120px]">
                    <AnimatePresence initial={false}>
                      {colTasks.map((task) => {
                        const owner = members.find(
                          (m) => m.id === task.assignedTo
                        );
                        const hack = hackathons.find(
                          (h) => h.id === task.hackathonId
                        );
                        const days = task.dueDateOnly
                          ? getDaysRemainingIST({
                              isAllDay: true,
                              dateOnly: task.dueDateOnly,
                              nowMs,
                            })
                          : null;
                        const prevStatus = getPrevStatus(col);
                        const nextStatus = getNextStatus(col);

                        return (
                          <motion.div
                            key={task.id}
                            layout
                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.94 }}
                            transition={{
                              type: "spring",
                              stiffness: 380,
                              damping: 30,
                            }}
                          >
                            <SpotlightCard className="rounded-xl border-[#DCE3E7] bg-[#FFFFFF] p-3.5 space-y-2.5 hover:border-[#0E7490]/35 dark:border-[#182A30] dark:bg-[#0B1114] dark:hover:border-[#5BB5C0]/35">
                              {/* Title + Priority */}
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={cn(
                                    "min-w-0 break-words text-xs font-medium leading-snug",
                                    col === "Completed"
                                      ? "line-through text-[#526270]/70 dark:text-[#8FA3AD]/60"
                                      : "text-[#0F172A] dark:text-[#F1F5F9]"
                                  )}
                                >
                                  {task.title}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => cyclePriority(task)}
                                  title="Click to cycle priority"
                                  className="cursor-pointer shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490]/40 dark:focus-visible:ring-[#5BB5C0]/50"
                                >
                                  <Badge tone={getPriorityTone(task.priority)}>
                                    {task.priority}
                                  </Badge>
                                </button>
                              </div>

                              {task.description && (
                                <p className="text-[11px] leading-relaxed text-[#526270] dark:text-[#8FA3AD] line-clamp-2 break-words">
                                  {task.description}
                                </p>
                              )}

                              {/* Meta row: Assignee, Hackathon, Countdown */}
                              {(owner ||
                                hack ||
                                (days !== null && col !== "Completed")) && (
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                                  {owner && (
                                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                                      <span
                                        className="h-2 w-2 shrink-0 rounded-full"
                                        style={{
                                          backgroundColor: owner.accentColor,
                                        }}
                                      />
                                      <span className="truncate max-w-[120px]">
                                        {owner.displayName}
                                      </span>
                                    </span>
                                  )}
                                  {hack && (
                                    <span className="inline-flex items-center rounded border border-[#DCE3E7] bg-[#EEF3F5] px-1.5 py-0.5 text-[10px] text-[#526270] truncate max-w-[140px] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]">
                                      {hack.name}
                                    </span>
                                  )}
                                  {days !== null && col !== "Completed" && (
                                    <span
                                      className={cn(
                                        "ml-auto inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px]",
                                        days < 0
                                          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                                          : days <= 1
                                          ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                                          : "border-[#DCE3E7] bg-[#F6F8F9] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]"
                                      )}
                                    >
                                      {days < 0 && (
                                        <AlertCircle className="h-2.5 w-2.5" />
                                      )}
                                      {formatCountdownLabel(days)}
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Actions row: Edit/Delete left, Back/Next right */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DCE3E7] dark:border-[#182A30]">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEdit(task)}
                                    aria-label={`Edit ${task.title}`}
                                    title="Edit task"
                                    className="rounded-md p-1 text-[#526270] transition-colors hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#F1F5F9] cursor-pointer"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playClick();
                                      setDeleteTarget(task);
                                    }}
                                    aria-label={`Delete ${task.title}`}
                                    title="Delete task"
                                    className="rounded-md p-1 text-[#526270] transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-[#8FA3AD] dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>

                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  {prevStatus && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveStatus(task.id, prevStatus)
                                      }
                                      title={`Move back to ${prevStatus}`}
                                      aria-label={`Move ${task.title} back to ${prevStatus}`}
                                      className="inline-flex items-center gap-1 rounded-md border border-[#DCE3E7] bg-[#EEF3F5] px-2 py-0.5 text-[10px] font-medium text-[#526270] hover:border-[#0E7490]/40 hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD] dark:hover:border-[#5BB5C0]/40 dark:hover:text-[#F1F5F9] transition-colors cursor-pointer"
                                    >
                                      <ArrowLeft className="h-2.5 w-2.5" />
                                      <span className="hidden sm:inline">
                                        {prevStatus}
                                      </span>
                                    </button>
                                  )}

                                  {nextStatus ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveStatus(task.id, nextStatus)
                                      }
                                      title={`Move to ${nextStatus}`}
                                      className="inline-flex items-center gap-1 rounded-md border border-[#0E7490]/30 bg-[#0E7490]/10 px-2 py-0.5 text-[10px] font-medium text-[#0E7490] hover:bg-[#0E7490]/18 dark:border-[#5BB5C0]/30 dark:bg-[#5BB5C0]/10 dark:text-[#5BB5C0] dark:hover:bg-[#5BB5C0]/20 transition-colors cursor-pointer"
                                    >
                                      {col === "In Progress" && (
                                        <CheckCircle2 className="h-2.5 w-2.5" />
                                      )}
                                      {nextStatus === "Completed"
                                        ? "Done"
                                        : nextStatus}
                                      <ArrowRight className="h-2.5 w-2.5" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveStatus(task.id, "To Do")
                                      }
                                      title="Reopen to To Do"
                                      className="inline-flex items-center gap-1 rounded-md border border-[#0E7490]/30 bg-[#0E7490]/10 px-2 py-0.5 text-[10px] font-medium text-[#0E7490] hover:bg-[#0E7490]/18 dark:border-[#5BB5C0]/30 dark:bg-[#5BB5C0]/10 dark:text-[#5BB5C0] dark:hover:bg-[#5BB5C0]/20 transition-colors cursor-pointer"
                                    >
                                      <RotateCcw className="h-2.5 w-2.5" />
                                      Reopen
                                    </button>
                                  )}
                                </div>
                              </div>
                            </SpotlightCard>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    {colTasks.length === 0 && (
                      <p className="py-10 text-center text-[11px] text-[#526270]/75 dark:text-[#8FA3AD]/65">
                        No tasks in {col}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Task" : "New Task"}
        subtitle="Synced live in Cloud Firestore."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
              Task Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to get done?"
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                Assignee
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className={INPUT_CLASS}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                Hackathon
              </label>
              <select
                value={hackathonId}
                onChange={(e) => setHackathonId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">General</option>
                {hackathons.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
                Due Date (IST)
              </label>
              <input
                type="date"
                value={dueDateOnly}
                onChange={(e) => setDueDateOnly(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#526270] dark:text-[#8FA3AD]">
              Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional context or deliverables..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Task"
        subtitle={deleteTarget?.title}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
            Permanently remove this task from the board? This action cannot be
            undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleConfirmDelete}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
