"use client";

import React, { useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, getPriorityTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import {
  formatCountdownLabel,
  getDaysRemainingIST,
} from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";
import type { TaskPriority, TaskStatus } from "@/types/calyx";

const COLUMNS: TaskStatus[] = ["To Do", "In Progress", "Completed"];
const PRIORITIES: TaskPriority[] = ["Low", "Medium", "High", "Urgent"];

export default function TasksPage() {
  const {
    tasks,
    hackathons,
    members,
    nowMs,
    addTask,
    updateTaskStatus,
  } = useCalyx();

  const [assigneeFilter, setAssigneeFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hackathonId, setHackathonId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDateOnly, setDueDateOnly] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");

  const visibleTasks = tasks.filter(
    (t) => assigneeFilter === "All" || t.assignedTo === assigneeFilter
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      description: description.trim(),
      hackathonId: hackathonId || undefined,
      assignedTo: assignedTo || undefined,
      dueDateOnly: dueDateOnly || undefined,
      status: "To Do",
      priority,
    });
    setTitle("");
    setDescription("");
    setHackathonId("");
    setAssignedTo("");
    setDueDateOnly("");
    setPriority("Medium");
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Tasks"
      subtitle="Kanban coordination across the team."
      actions={
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New Task
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Member Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setAssigneeFilter("All")}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
              assigneeFilter === "All"
                ? "bg-sky-50 dark:bg-[#0D2E35] text-sky-700 dark:text-[#9AD8E0] border border-sky-200 dark:border-[#1B4B55]"
                : "bg-white dark:bg-[#0A0E10] text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-[#162226] hover:text-zinc-800 dark:text-zinc-200"
            }`}
          >
            All Members
          </button>
          {members.map((m) => (
            <button
              key={m.id}
              onClick={() => setAssigneeFilter(m.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                assigneeFilter === m.id
                  ? "bg-sky-50 dark:bg-[#0D2E35] text-sky-700 dark:text-[#9AD8E0] border border-sky-200 dark:border-[#1B4B55]"
                  : "bg-white dark:bg-[#0A0E10] text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-[#162226] hover:text-zinc-800 dark:text-zinc-200"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: m.accentColor }}
              />
              {m.displayName}
            </button>
          ))}
        </div>

        {/* 3-Column Kanban */}
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const colTasks = visibleTasks.filter((t) => t.status === col);
            return (
              <div
                key={col}
                className="rounded-xl border border-white/[0.07] bg-[#0C0C10] p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
                    {col}
                  </span>
                  <span className="rounded-md bg-zinc-100 dark:bg-[#0F1618] px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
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
                      <Card key={task.id} interactive className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                            {task.title}
                          </p>
                          <Badge tone={getPriorityTone(task.priority)}>
                            {task.priority}
                          </Badge>
                        </div>

                        {task.description && (
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-[#162226] text-[11px]">
                          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 truncate">
                            {owner && (
                              <span className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: owner.accentColor }}
                                />
                                {owner.displayName}
                              </span>
                            )}
                            {hack && <span className="truncate">· {hack.name}</span>}
                          </div>

                          <button
                            onClick={() => updateTaskStatus(task.id, nextStatus)}
                            title={`Move to ${nextStatus}`}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-sky-600 dark:text-[#8CD2DC] hover:bg-sky-50 dark:bg-[#0D2E35] transition-colors cursor-pointer shrink-0"
                          >
                            {col === "Completed" ? "Reopen" : nextStatus}
                            <ArrowRight className="h-2.5 w-2.5" />
                          </button>
                        </div>

                        {task.dueDateOnly && col !== "Completed" && (
                          <p
                            className={`font-mono text-[10px] ${
                              days !== null && days < 0
                                ? "text-zinc-600 dark:text-zinc-300"
                                : days !== null && days <= 1
                                ? "text-sky-600 dark:text-[#5BB5C0]"
                                : "text-zinc-500 dark:text-zinc-400"
                            }`}
                          >
                            {formatCountdownLabel(days)}
                          </p>
                        )}
                      </Card>
                    );
                  })}
                  {colTasks.length === 0 && (
                    <p className="py-8 text-center text-[11px] text-zinc-600">
                      No tasks in {col}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Task"
        subtitle="Assign actionable work to a team member."
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              Task Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Deploy Firestore rules to emulator"
              className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Assignee
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Hackathon
              </label>
              <select
                value={hackathonId}
                onChange={(e) => setHackathonId(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Due Date (IST)
              </label>
              <input
                type="date"
                value={dueDateOnly}
                onChange={(e) => setDueDateOnly(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional context or acceptance criteria..."
              className="w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] p-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Task
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
