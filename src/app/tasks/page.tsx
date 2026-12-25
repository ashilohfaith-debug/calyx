"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CheckCircle2, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, getPriorityTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import {
  formatCountdownLabel,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";
import type { Task, TaskPriority, TaskStatus } from "@/types/calyx";

const COLUMNS: { status: TaskStatus; dot: string }[] = [
  { status: "To Do", dot: "bg-zinc-400" },
  { status: "In Progress", dot: "bg-[#5BB5C0]" },
  { status: "Completed", dot: "bg-emerald-500" },
];
const PRIORITIES: TaskPriority[] = ["Low", "Medium", "High", "Urgent"];

const INPUT_CLASS =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#5BB5C0] focus:bg-white focus:outline-none dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-100 dark:placeholder:text-zinc-500";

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
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hackathonId, setHackathonId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDateOnly, setDueDateOnly] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");

  const visibleTasks = tasks.filter(
    (t) => assigneeFilter === "All" || t.assignedTo === assigneeFilter
  );

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setHackathonId("");
    setAssignedTo("");
    setDueDateOnly("");
    setPriority("Medium");
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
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
    setModalOpen(false);
  };

  const cyclePriority = (task: Task) => {
    const idx = PRIORITIES.indexOf(task.priority);
    const next = PRIORITIES[(idx + 1) % PRIORITIES.length];
    updateTaskPriority(task.id, next);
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
      <div className="space-y-5">
        {/* Animated Member Filter Tabs */}
        <div className="overflow-x-auto pb-1">
          <AnimatedTabs
            layoutId="tasks-member-tab"
            value={assigneeFilter}
            onChange={setAssigneeFilter}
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

        {/* 3-Column Dual-Theme Animated Kanban */}
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map(({ status: col, dot }) => {
            const colTasks = visibleTasks.filter((t) => t.status === col);
            return (
              <div
                key={col}
                className="rounded-2xl border border-zinc-200/90 bg-zinc-50/75 p-3.5 space-y-3 dark:border-[#162226] dark:bg-[#080C0E]"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
                    <span className={`h-2 w-2 rounded-full ${dot}`} />
                    {col}
                  </span>
                  <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-[#1B2C31] dark:bg-[#0F1618] dark:text-zinc-400">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5 min-h-[120px]">
                  <AnimatePresence initial={false}>
                    {colTasks.map((task) => {
                      const owner = members.find((m) => m.id === task.assignedTo);
                      const hack = hackathons.find((h) => h.id === task.hackathonId);
                      const days = getDaysRemainingIST({
                        isAllDay: true,
                        dateOnly: task.dueDateOnly,
                        nowMs,
                      });
                      const nextStatus: TaskStatus =
                        col === "To Do"
                          ? "In Progress"
                          : col === "In Progress"
                          ? "Completed"
                          : "To Do";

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
                          <SpotlightCard className="p-3.5 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-xs font-medium leading-snug ${
                                  col === "Completed"
                                    ? "line-through text-zinc-400 dark:text-zinc-500"
                                    : "text-zinc-900 dark:text-zinc-100"
                                }`}
                              >
                                {task.title}
                              </p>
                              <button
                                type="button"
                                onClick={() => cyclePriority(task)}
                                title="Click to cycle priority"
                                className="cursor-pointer shrink-0"
                              >
                                <Badge tone={getPriorityTone(task.priority)}>
                                  {task.priority}
                                </Badge>
                              </button>
                            </div>

                            {task.description && (
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                {task.description}
                              </p>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-[#162226] text-[11px]">
                              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 truncate">
                                {owner && (
                                  <span className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300">
                                    <span
                                      className="h-2 w-2 rounded-full"
                                      style={{ backgroundColor: owner.accentColor }}
                                    />
                                    {owner.displayName}
                                  </span>
                                )}
                                {hack && (
                                  <span className="truncate">· {hack.name}</span>
                                )}
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEdit(task)}
                                  aria-label="Edit task"
                                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-[#132024] dark:hover:text-zinc-100 cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteTask(task.id)}
                                  aria-label="Delete task"
                                  className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateTaskStatus(task.id, nextStatus)}
                                  title={`Move to ${nextStatus}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#5BB5C0]/30 bg-[#5BB5C0]/10 px-2 py-0.5 text-[10px] font-medium text-[#0284C7] dark:text-[#8CD2DC] hover:bg-[#5BB5C0]/20 transition-colors cursor-pointer"
                                >
                                  {col === "In Progress" && (
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                  )}
                                  {col === "Completed" ? "Reopen" : nextStatus}
                                  <ArrowRight className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            </div>

                            {task.dueDateOnly && col !== "Completed" && (
                              <p
                                className={`font-mono text-[10px] ${
                                  days !== null && days < 0
                                    ? "text-rose-500"
                                    : days !== null && days <= 1
                                    ? "text-amber-500 dark:text-amber-400"
                                    : "text-zinc-400 dark:text-zinc-500"
                                }`}
                              >
                                {formatCountdownLabel(days)}
                              </p>
                            )}
                          </SpotlightCard>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  {colTasks.length === 0 && (
                    <p className="py-10 text-center text-[11px] text-zinc-400 dark:text-zinc-600">
                      No tasks in {col}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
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
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
