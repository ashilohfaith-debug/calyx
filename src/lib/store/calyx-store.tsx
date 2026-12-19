"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { verifyLocalAccount } from "@/lib/auth/local-accounts";
import type {
  ActivityItem,
  ApplicationStatus,
  Hackathon,
  LifecycleStatus,
  Milestone,
  MilestoneStatus,
  NotificationItem,
  Task,
  TaskPriority,
  TaskStatus,
  Team,
  TeamMember,
} from "@/types/calyx";

interface CalyxState {
  currentUserId: string | null;
  theme: "light" | "dark";
  teamName: string;
  inviteCodePreview: string;
  teams: Team[];
  members: TeamMember[];
  hackathons: Hackathon[];
  milestones: Milestone[];
  tasks: Task[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
}

function createInitialState(): CalyxState {
  return {
    currentUserId: null,
    theme: "light",
    teamName: "Calyx Workspace",
    inviteCodePreview: "",
    teams: [],
    members: [],
    hackathons: [],
    milestones: [],
    tasks: [],
    activities: [],
    notifications: [],
  };
}

interface CalyxContextValue extends CalyxState {
  nowMs: number | null;
  authReady: boolean;
  activeUsername: string | null;
  currentMember: TeamMember | undefined;
  unreadCount: number;
  toggleTheme: () => void;
  loginWithPassword: (
    username: string,
    password: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  joinWorkspace: (displayName: string, role?: TeamMember["role"]) => void;
  createTeamWithDeadline: (data: {
    name: string;
    deadlineTitle: string;
    deadlineDate: string;
    description?: string;
    members: string[];
  }) => void;
  addHackathon: (
    data: Omit<Hackathon, "id" | "createdBy" | "createdAt" | "updatedAt">
  ) => string;
  updateHackathonStatuses: (
    id: string,
    updates: { lifecycleStatus?: LifecycleStatus; applicationStatus?: ApplicationStatus }
  ) => void;
  addMilestone: (
    data: Omit<Milestone, "id" | "createdBy" | "createdAt" | "updatedAt">
  ) => void;
  updateMilestoneStatus: (id: string, status: MilestoneStatus) => void;
  addTask: (data: Omit<Task, "id" | "createdBy" | "createdAt" | "updatedAt">) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  updateTaskPriority: (id: string, priority: TaskPriority) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toggleFcmPreference: () => void;
  regenerateInviteCode: () => void;
  resetDemoWorkspace: () => void;
}

const CalyxContext = createContext<CalyxContextValue | null>(null);
const ACTIVE_USER_KEY = "calyx_active_user_v1";
const WORKSPACE_PREFIX = "calyx_workspace_user_";

function getUserStorageKey(username: string): string {
  return `${WORKSPACE_PREFIX}${username}`;
}

export function CalyxStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CalyxState>(createInitialState);
  const [activeUsername, setActiveUsername] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
      try {
        const savedUser = localStorage.getItem(ACTIVE_USER_KEY);
        if (savedUser) {
          setActiveUsername(savedUser);
          const raw = localStorage.getItem(getUserStorageKey(savedUser));
          if (raw) {
            const parsed = JSON.parse(raw) as CalyxState;
            if (parsed && Array.isArray(parsed.hackathons)) {
              setState({
                ...parsed,
                theme: parsed.theme === "dark" ? "dark" : "light",
                teams: Array.isArray(parsed.teams) ? parsed.teams : [],
              });
            }
          }
        }
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", state.theme === "dark");
    if (!activeUsername) return;
    try {
      localStorage.setItem(
        getUserStorageKey(activeUsername),
        JSON.stringify(state)
      );
    } catch {
      // ignore storage errors
    }
  }, [state, hydrated, activeUsername]);

  const loginWithPassword: CalyxContextValue["loginWithPassword"] = (
    username,
    password
  ) => {
    const account = verifyLocalAccount(username, password);
    if (!account) {
      return {
        ok: false,
        error: "Invalid username or password. Use shiloh, kevin, or leela.",
      };
    }

    let nextState = createInitialState();
    try {
      const raw = localStorage.getItem(getUserStorageKey(account.username));
      if (raw) {
        const parsed = JSON.parse(raw) as CalyxState;
        if (parsed && Array.isArray(parsed.hackathons)) {
          nextState = {
            ...parsed,
            theme: parsed.theme === "dark" ? "dark" : "light",
            teams: Array.isArray(parsed.teams) ? parsed.teams : [],
          };
        }
      }
      localStorage.setItem(ACTIVE_USER_KEY, account.username);
    } catch {
      // ignore storage errors
    }

    const existingMember = nextState.members.find(
      (m) => m.id === `user-${account.username}`
    );
    if (!existingMember) {
      const member: TeamMember = {
        id: `user-${account.username}`,
        displayName: account.displayName,
        role: "Builder",
        avatarInitials: account.initials,
        accentColor: account.color,
        joinedAt: new Date().toISOString(),
        isActive: true,
        fcmEnabled: false,
      };
      nextState = {
        ...nextState,
        currentUserId: member.id,
        members: [...nextState.members, member],
      };
    } else {
      nextState = {
        ...nextState,
        currentUserId: existingMember.id,
      };
    }

    setActiveUsername(account.username);
    setState(nextState);
    return { ok: true };
  };

  const logout = () => {
    try {
      localStorage.removeItem(ACTIVE_USER_KEY);
    } catch {
      // ignore
    }
    setActiveUsername(null);
    setState(createInitialState());
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  };

  const currentMember = state.members.find((m) => m.id === state.currentUserId);
  const unreadCount = state.notifications.filter((n) => !n.isRead).length;

  const pushActivity = (
    prev: CalyxState,
    entry: Omit<ActivityItem, "id" | "actorId" | "actorName" | "createdAt">
  ): ActivityItem[] => {
    const actor = prev.members.find((m) => m.id === prev.currentUserId) ?? prev.members[0];
    const nextItem: ActivityItem = {
      id: `act-${Date.now()}`,
      actorId: actor?.id ?? "mem-1",
      actorName: actor?.displayName ?? "Team Member",
      createdAt: new Date().toISOString(),
      ...entry,
    };
    return [nextItem, ...prev.activities].slice(0, 40);
  };

  const joinWorkspace = (displayName: string, role: TeamMember["role"] = "Builder") => {
    const trimmed = displayName.trim();
    if (!trimmed) return;
    setState((prev) => {
      const existing = prev.members.find(
        (m) => m.displayName.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        return { ...prev, currentUserId: existing.id };
      }
      const initials = trimmed
        .split(/\s+/)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2);
      const newMember: TeamMember = {
        id: `mem-${Date.now()}`,
        displayName: trimmed,
        role,
        avatarInitials: initials || "CX",
        accentColor: "#F59E0B",
        joinedAt: new Date().toISOString(),
        isActive: true,
        fcmEnabled: false,
      };
      const next: CalyxState = {
        ...prev,
        currentUserId: newMember.id,
        members: [...prev.members, newMember],
      };
      next.activities = [
        {
          id: `act-${Date.now()}`,
          actorId: newMember.id,
          actorName: newMember.displayName,
          actionType: "member_joined",
          entityType: "member",
          entityId: newMember.id,
          summary: `${newMember.displayName} joined ${prev.teamName}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.activities,
      ];
      return next;
    });
  };

  const createTeamWithDeadline: CalyxContextValue["createTeamWithDeadline"] = (
    data
  ) => {
    setState((prev) => {
      const ts = Date.now();
      const teamId = `team-${ts}`;
      const milestoneId = `ms-${ts}`;
      const now = new Date().toISOString();
      const newTeam: Team = {
        id: teamId,
        name: data.name,
        deadlineTitle: data.deadlineTitle,
        deadlineDate: data.deadlineDate,
        description: data.description,
        members: data.members,
        createdAt: now,
      };
      const newMilestone: Milestone = {
        id: milestoneId,
        hackathonId: teamId,
        title: `${data.name}: ${data.deadlineTitle}`,
        description:
          data.description ||
          `Team ${data.name}${data.members.length > 0 ? ` (${data.members.join(", ")})` : ""}`,
        isAllDay: true,
        dateOnly: data.deadlineDate,
        status: "pending",
        reminderOffsets: [7, 3, 1, 0],
        createdBy: prev.currentUserId ?? "mem-1",
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        teams: [newTeam, ...(prev.teams ?? [])],
        milestones: [...prev.milestones, newMilestone],
        activities: pushActivity(prev, {
          actionType: "deadline_updated",
          entityType: "milestone",
          entityId: milestoneId,
          summary: `Created team '${data.name}' with deadline '${data.deadlineTitle}' (${data.deadlineDate})`,
        }),
      };
    });
  };

  const addHackathon: CalyxContextValue["addHackathon"] = (data) => {
    const id = `hack-${Date.now()}`;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      hackathons: [
        {
          ...data,
          id,
          createdBy: prev.currentUserId ?? "mem-1",
          createdAt: now,
          updatedAt: now,
        },
        ...prev.hackathons,
      ],
      activities: pushActivity(prev, {
        actionType: "hackathon_added",
        entityType: "hackathon",
        entityId: id,
        summary: `Added ${data.name} (${data.lifecycleStatus})`,
      }),
    }));
    return id;
  };

  const updateHackathonStatuses: CalyxContextValue["updateHackathonStatuses"] = (
    id,
    updates
  ) => {
    setState((prev) => {
      const target = prev.hackathons.find((h) => h.id === id);
      if (!target) return prev;
      return {
        ...prev,
        hackathons: prev.hackathons.map((h) =>
          h.id === id ? { ...h, ...updates, updatedAt: new Date().toISOString() } : h
        ),
        activities: pushActivity(prev, {
          actionType: "hackathon_added",
          entityType: "hackathon",
          entityId: id,
          summary: `Updated ${target.name} status`,
        }),
      };
    });
  };

  const addMilestone: CalyxContextValue["addMilestone"] = (data) => {
    const id = `ms-${Date.now()}`;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          ...data,
          id,
          createdBy: prev.currentUserId ?? "mem-1",
          createdAt: now,
          updatedAt: now,
        },
      ],
      activities: pushActivity(prev, {
        actionType: "deadline_updated",
        entityType: "milestone",
        entityId: id,
        summary: `Added milestone '${data.title}'`,
      }),
    }));
  };

  const updateMilestoneStatus: CalyxContextValue["updateMilestoneStatus"] = (id, status) => {
    setState((prev) => {
      const target = prev.milestones.find((m) => m.id === id);
      if (!target) return prev;
      return {
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === id ? { ...m, status, updatedAt: new Date().toISOString() } : m
        ),
        activities: pushActivity(prev, {
          actionType: status === "completed" ? "milestone_completed" : "deadline_updated",
          entityType: "milestone",
          entityId: id,
          summary: `${status === "completed" ? "Completed" : "Updated"} milestone '${target.title}'`,
        }),
      };
    });
  };

  const addTask: CalyxContextValue["addTask"] = (data) => {
    const id = `task-${Date.now()}`;
    const now = new Date().toISOString();
    setState((prev) => {
      const assignee = prev.members.find((m) => m.id === data.assignedTo);
      return {
        ...prev,
        tasks: [
          {
            ...data,
            id,
            createdBy: prev.currentUserId ?? "mem-1",
            createdAt: now,
            updatedAt: now,
          },
          ...prev.tasks,
        ],
        activities: pushActivity(prev, {
          actionType: "task_assigned",
          entityType: "task",
          entityId: id,
          summary: assignee
            ? `Created task '${data.title}' for ${assignee.displayName}`
            : `Created task '${data.title}'`,
        }),
      };
    });
  };

  const updateTaskStatus: CalyxContextValue["updateTaskStatus"] = (id, status) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
        ),
        activities: pushActivity(prev, {
          actionType: status === "Completed" ? "task_completed" : "task_assigned",
          entityType: "task",
          entityId: id,
          summary: `Moved '${target.title}' to ${status}`,
        }),
      };
    });
  };

  const updateTaskPriority: CalyxContextValue["updateTaskPriority"] = (id, priority) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, priority, updatedAt: new Date().toISOString() } : t
      ),
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  };

  const toggleFcmPreference = () => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === prev.currentUserId ? { ...m, fcmEnabled: !m.fcmEnabled } : m
      ),
    }));
  };

  const regenerateInviteCode = () => {
    const num = Math.floor(1000 + Math.random() * 9000);
    setState((prev) => ({ ...prev, inviteCodePreview: `CLX-${num}-PROD` }));
  };

  const resetDemoWorkspace = () => {
    const fresh = createInitialState();
    setState(fresh);
    if (!activeUsername) return;
    try {
      localStorage.setItem(
        getUserStorageKey(activeUsername),
        JSON.stringify(fresh)
      );
    } catch {
      // ignore
    }
  };

  return (
    <CalyxContext.Provider
      value={{
        ...state,
        nowMs,
        authReady: hydrated,
        activeUsername,
        currentMember,
        unreadCount,
        toggleTheme,
        loginWithPassword,
        logout,
        joinWorkspace,
        createTeamWithDeadline,
        addHackathon,
        updateHackathonStatuses,
        addMilestone,
        updateMilestoneStatus,
        addTask,
        updateTaskStatus,
        updateTaskPriority,
        markNotificationRead,
        markAllNotificationsRead,
        toggleFcmPreference,
        regenerateInviteCode,
        resetDemoWorkspace,
      }}
    >
      {children}
    </CalyxContext.Provider>
  );
}

export function useCalyx() {
  const ctx = useContext(CalyxContext);
  if (!ctx) {
    throw new Error("useCalyx must be used within CalyxStoreProvider");
  }
  return ctx;
}
