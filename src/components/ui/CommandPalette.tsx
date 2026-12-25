"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Command,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Trophy,
  Users,
  Video,
} from "lucide-react";
import { useCalyx } from "@/lib/store/calyx-store";
import { cn } from "@/lib/utils";

interface CommandAction {
  id: string;
  group: "Navigate" | "Actions" | "Hackathons" | "Tasks" | "Meetings" | "Research";
  label: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onOpenCreateTeam,
}: {
  open: boolean;
  onClose: () => void;
  onOpenCreateTeam: () => void;
}) {
  const router = useRouter();
  const { hackathons, tasks, meetings, research, theme, toggleTheme } = useCalyx();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo<CommandAction[]>(() => {
    const go = (path: string) => () => {
      router.push(path);
      onClose();
    };

    const base: CommandAction[] = [
      {
        id: "act-create",
        group: "Actions",
        label: "Create Team & Deadline",
        hint: "Schedule on IST calendar",
        icon: Plus,
        run: () => {
          onClose();
          onOpenCreateTeam();
        },
      },
      {
        id: "act-theme",
        group: "Actions",
        label: theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        hint: "Theme",
        icon: theme === "dark" ? Sun : Moon,
        run: () => {
          toggleTheme();
          onClose();
        },
      },
      { id: "nav-dash", group: "Navigate", label: "Command Center", hint: "/dashboard", icon: LayoutDashboard, run: go("/dashboard") },
      { id: "nav-hack", group: "Navigate", label: "Hackathons", hint: "/hackathons", icon: Trophy, run: go("/hackathons") },
      { id: "nav-cal", group: "Navigate", label: "Shared Calendar", hint: "/calendar", icon: CalendarDays, run: go("/calendar") },
      { id: "nav-tasks", group: "Navigate", label: "Tasks Kanban", hint: "/tasks", icon: CheckSquare, run: go("/tasks") },
      { id: "nav-meets", group: "Navigate", label: "Meetings & Summaries", hint: "/meetings", icon: Video, run: go("/meetings") },
      { id: "nav-res", group: "Navigate", label: "Research Log", hint: "/research", icon: BookOpen, run: go("/research") },
      { id: "nav-notif", group: "Navigate", label: "Notifications", hint: "/notifications", icon: Bell, run: go("/notifications") },
      { id: "nav-team", group: "Navigate", label: "Team Members", hint: "/team", icon: Users, run: go("/team") },
      { id: "nav-set", group: "Navigate", label: "Settings", hint: "/settings", icon: Settings, run: go("/settings") },
    ];

    for (const h of hackathons.slice(0, 6)) {
      base.push({
        id: `hack-${h.id}`,
        group: "Hackathons",
        label: h.name,
        hint: h.lifecycleStatus,
        icon: Trophy,
        run: go(`/hackathons/${h.id}`),
      });
    }
    for (const t of tasks.slice(0, 5)) {
      base.push({
        id: `task-${t.id}`,
        group: "Tasks",
        label: t.title,
        hint: `${t.status} · ${t.priority}`,
        icon: CheckSquare,
        run: go("/tasks"),
      });
    }
    for (const m of meetings.slice(0, 5)) {
      base.push({
        id: `meet-${m.id}`,
        group: "Meetings",
        label: m.title,
        hint: m.dateOnly,
        icon: Video,
        run: go("/meetings"),
      });
    }
    for (const r of research.slice(0, 5)) {
      base.push({
        id: `res-${r.id}`,
        group: "Research",
        label: r.title,
        hint: `${r.author} · ${r.dateOnly}`,
        icon: BookOpen,
        run: go("/research"),
      });
    }

    return base;
  }, [hackathons, tasks, meetings, research, theme, toggleTheme, router, onClose, onOpenCreateTeam]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 12);
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        (a.hint && a.hint.toLowerCase().includes(q))
    );
  }, [actions, query]);

  const clampedIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      setQuery("");
      setSelectedIndex(0);
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(focusTimer);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) =>
        filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[clampedIndex]) {
      e.preventDefault();
      filtered[clampedIndex].run();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command Palette"
          onKeyDown={handleKeyDown}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F172A]/35 dark:bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -6 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE3E7] bg-white shadow-2xl dark:border-[#182A30] dark:bg-[#0B1114]"
          >
            <div className="flex items-center gap-2.5 border-b border-[#DCE3E7] px-4 py-3 dark:border-[#182A30]">
              <Search className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Jump to page, hackathon, meeting, research, or action..."
                className="w-full bg-transparent text-xs text-[#0F172A] placeholder:text-[#526270]/70 focus:outline-none dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/70"
              />
              <kbd className="rounded border border-[#DCE3E7] bg-[#EEF3F5] px-1.5 py-0.5 font-mono text-[10px] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[340px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#526270] dark:text-[#8FA3AD]">
                  No matches for &ldquo;{query}&rdquo;
                </p>
              ) : (
                <div className="space-y-0.5">
                  {filtered.map((item, idx) => {
                    const Icon = item.icon;
                    const active = idx === clampedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={item.run}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                          active
                            ? "border-[#0E7490] bg-[#0E7490] text-white dark:border-[#1F6A7D] dark:bg-[#134E5E] dark:text-white"
                            : "border-transparent text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#F1F5F9] dark:hover:bg-[#111B1F]"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              active ? "text-white/90 dark:text-[#5BB5C0]" : "text-[#526270] dark:text-[#8FA3AD]"
                            )}
                          />
                          <span className="truncate font-medium">{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span
                            className={cn(
                              "font-mono text-[10px]",
                              active ? "text-white/80" : "text-[#526270] dark:text-[#8FA3AD]"
                            )}
                          >
                            {item.hint ?? item.group}
                          </span>
                          {active && <ArrowRight className="h-3 w-3 opacity-80" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#DCE3E7] bg-[#F6F8F9] px-4 py-2 text-[10px] text-[#526270] dark:border-[#182A30] dark:bg-[#070C0E] dark:text-[#8FA3AD]">
              <span className="inline-flex items-center gap-1">
                <Command className="h-3 w-3" /> Quick Navigate
              </span>
              <span className="font-mono">↑↓ move · ↵ open</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
