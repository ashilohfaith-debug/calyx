"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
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

function addDaysToDateOnly(baseDateOnly: string, deltaDays: number): string {
  const [y, m, d] = baseDateOnly.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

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
  const today = "2026-12-04";
  const nowIso = "2026-12-04T10:00:00.000Z";
  const baseMs = Date.parse(nowIso);

  const members: TeamMember[] = [
    {
      id: "mem-1",
      displayName: "Kevin",
      role: "Lead",
      avatarInitials: "KV",
      accentColor: "#F59E0B",
      joinedAt: "2026-11-12T09:00:00.000Z",
      isActive: true,
      fcmEnabled: true,
    },
    {
      id: "mem-2",
      displayName: "Shiloh",
      role: "Builder",
      avatarInitials: "SH",
      accentColor: "#22D3EE",
      joinedAt: "2026-11-12T09:15:00.000Z",
      isActive: true,
      fcmEnabled: true,
    },
    {
      id: "mem-3",
      displayName: "Aarav",
      role: "Designer",
      avatarInitials: "AA",
      accentColor: "#34D399",
      joinedAt: "2026-11-14T11:30:00.000Z",
      isActive: true,
      fcmEnabled: false,
    },
    {
      id: "mem-4",
      displayName: "Meera",
      role: "Researcher",
      avatarInitials: "MR",
      accentColor: "#F472B6",
      joinedAt: "2026-11-16T14:20:00.000Z",
      isActive: true,
      fcmEnabled: true,
    },
  ];

  const hackathons: Hackathon[] = [
    {
      id: "hack-1",
      name: "ETHIndia 2026",
      description:
        "Asia's largest Ethereum & decentralized systems hackathon. Building a zero-knowledge verifiable credential verifier for student builders.",
      organizer: "Devfolio & ETHGlobal",
      websiteUrl: "https://ethindia.co",
      mode: "offline",
      location: "KTPO, Bengaluru",
      registrationOpensAt: addDaysToDateOnly(today, -20),
      registrationDeadline: addDaysToDateOnly(today, 2),
      eventStartAt: addDaysToDateOnly(today, 14),
      eventEndAt: addDaysToDateOnly(today, 16),
      eligibility: "Open to all builders globally; 18+",
      teamSize: "2–4 members",
      prizeInfo: "$100,000+ in bounties & tracks",
      notes: "Focus on Account Abstraction + ZK proof verification speed on mobile.",
      lifecycleStatus: "Applied",
      applicationStatus: "Under Review",
      createdBy: "mem-1",
      createdAt: "2026-11-15T10:00:00.000Z",
      updatedAt: nowIso,
    },
    {
      id: "hack-2",
      name: "Google Cloud GenAI Exchange",
      description:
        "National AI engineering challenge focused on multi-agent workflows and Gemini 2.5/4 tool-use reliability.",
      organizer: "Google Cloud India",
      websiteUrl: "https://vision.hack2skill.com",
      mode: "hybrid",
      location: "Online + Bengaluru Finals",
      registrationOpensAt: addDaysToDateOnly(today, -15),
      registrationDeadline: addDaysToDateOnly(today, 6),
      eventStartAt: addDaysToDateOnly(today, 9),
      eventEndAt: addDaysToDateOnly(today, 25),
      eligibility: "Students & early-career developers in India",
      teamSize: "1–4 members",
      prizeInfo: "₹15,00,000 prize pool + Cloud credits",
      notes: "Submit architecture diagram and 2-minute prototype walkthrough before Round 1.",
      lifecycleStatus: "Registered",
      applicationStatus: "Shortlisted",
      createdBy: "mem-2",
      createdAt: "2026-11-18T08:30:00.000Z",
      updatedAt: nowIso,
    },
    {
      id: "hack-3",
      name: "Vercel Ship AI Hack",
      description:
        "48-hour global sprint crafting AI-native developer tools with Next.js App Router and streaming UI.",
      organizer: "Vercel",
      websiteUrl: "https://vercel.com",
      mode: "online",
      registrationOpensAt: addDaysToDateOnly(today, -5),
      registrationDeadline: addDaysToDateOnly(today, 12),
      eventStartAt: addDaysToDateOnly(today, 19),
      eventEndAt: addDaysToDateOnly(today, 21),
      eligibility: "Global",
      teamSize: "1–5 members",
      prizeInfo: "$25,000 + Vercel Pro credits",
      notes: "Evaluate whether to reuse our Calyx UI primitives.",
      lifecycleStatus: "Evaluating",
      applicationStatus: "Preparing Application",
      createdBy: "mem-3",
      createdAt: "2026-11-28T16:00:00.000Z",
      updatedAt: nowIso,
    },
  ];

  const milestones: Milestone[] = [
    {
      id: "ms-1",
      hackathonId: "hack-1",
      title: "ETHIndia Registration Closes",
      description: "Final lock for team member profiles and GitHub links on Devfolio.",
      isAllDay: true,
      dateOnly: addDaysToDateOnly(today, 2),
      status: "pending",
      assignedMemberId: "mem-1",
      reminderOffsets: [7, 3, 1, 0],
      createdBy: "mem-1",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ms-2",
      hackathonId: "hack-2",
      title: "Round 1 Abstract & Architecture Deck",
      description: "Upload PDF architecture + agent orchestration flow before 11:59 PM IST.",
      isAllDay: false,
      dueAt: `${addDaysToDateOnly(today, 1)}T18:29:00.000Z`, // 23:59 IST
      status: "pending",
      assignedMemberId: "mem-2",
      reminderOffsets: [7, 3, 1, 0],
      createdBy: "mem-2",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ms-3",
      hackathonId: "hack-2",
      title: "Prototype Video Submission",
      description: "2-minute screen recording demonstrating live tool execution.",
      isAllDay: true,
      dateOnly: addDaysToDateOnly(today, 6),
      status: "pending",
      assignedMemberId: "mem-3",
      reminderOffsets: [7, 3, 1, 0],
      createdBy: "mem-2",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ms-4",
      hackathonId: "hack-1",
      title: "Idea Pitch & Track Selection",
      description: "Finalize primary bounty tracks and smart contract scope.",
      isAllDay: true,
      dateOnly: addDaysToDateOnly(today, -2),
      status: "completed",
      assignedMemberId: "mem-4",
      reminderOffsets: [3, 1, 0],
      createdBy: "mem-1",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ms-5",
      hackathonId: "hack-3",
      title: "Vercel Ship Application Deadline",
      description: "Submit team roster and project concept pitch.",
      isAllDay: true,
      dateOnly: addDaysToDateOnly(today, 12),
      status: "pending",
      assignedMemberId: "mem-1",
      reminderOffsets: [7, 3, 1, 0],
      createdBy: "mem-3",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const tasks: Task[] = [
    {
      id: "task-1",
      hackathonId: "hack-2",
      title: "Finalize Gemini agent sequence diagram",
      description: "Export high-res SVG and embed into Round 1 deck.",
      assignedTo: "mem-3",
      dueDateOnly: addDaysToDateOnly(today, 1),
      status: "In Progress",
      priority: "Urgent",
      createdBy: "mem-2",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task-2",
      hackathonId: "hack-1",
      title: "Verify Devfolio profiles for all 4 members",
      description: "Ensure GitHub handles and bio links are complete before registration locks.",
      assignedTo: "mem-1",
      dueDateOnly: addDaysToDateOnly(today, 2),
      status: "To Do",
      priority: "High",
      createdBy: "mem-1",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task-3",
      hackathonId: "hack-1",
      title: "Benchmark Noir ZK proof latency on mobile",
      description: "Test proof generation time on mid-range Android Chrome.",
      assignedTo: "mem-2",
      dueDateOnly: addDaysToDateOnly(today, 5),
      status: "To Do",
      priority: "Medium",
      createdBy: "mem-1",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task-4",
      hackathonId: "hack-2",
      title: "Draft problem statement & impact metrics",
      description: "Summarize benchmark references and target user workflow.",
      assignedTo: "mem-4",
      dueDateOnly: addDaysToDateOnly(today, -1),
      status: "Completed",
      priority: "High",
      createdBy: "mem-4",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const activities: ActivityItem[] = [
    {
      id: "act-1",
      actorId: "mem-2",
      actorName: "Shiloh",
      actionType: "deadline_updated",
      entityType: "milestone",
      entityId: "ms-2",
      summary: "Set Round 1 Abstract & Architecture Deck deadline for tomorrow 11:59 PM IST",
      createdAt: new Date(baseMs - 42 * 60000).toISOString(),
    },
    {
      id: "act-2",
      actorId: "mem-4",
      actorName: "Meera",
      actionType: "milestone_completed",
      entityType: "milestone",
      entityId: "ms-4",
      summary: "Completed milestone Idea Pitch & Track Selection for ETHIndia 2026",
      createdAt: new Date(baseMs - 4 * 3600000).toISOString(),
    },
    {
      id: "act-3",
      actorId: "mem-3",
      actorName: "Aarav",
      actionType: "hackathon_added",
      entityType: "hackathon",
      entityId: "hack-3",
      summary: "Added Vercel Ship AI Hack to team pipeline (Evaluating)",
      createdAt: new Date(baseMs - 18 * 3600000).toISOString(),
    },
    {
      id: "act-4",
      actorId: "mem-1",
      actorName: "Kevin",
      actionType: "task_assigned",
      entityType: "task",
      entityId: "task-1",
      summary: "Assigned 'Finalize Gemini agent sequence diagram' to Aarav",
      createdAt: new Date(baseMs - 26 * 3600000).toISOString(),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: "notif-1",
      type: "deadline_reminder",
      title: "1-Day Reminder: Round 1 Abstract & Architecture Deck",
      body: "Due tomorrow at 11:59 PM IST for Google Cloud GenAI Exchange.",
      entityType: "milestone",
      entityId: "ms-2",
      hackathonId: "hack-2",
      isRead: false,
      createdAt: new Date(baseMs - 25 * 60000).toISOString(),
    },
    {
      id: "notif-2",
      type: "task_assigned",
      title: "Urgent Task: Finalize Gemini agent sequence diagram",
      body: "Assigned to Aarav · Due tomorrow.",
      entityType: "task",
      entityId: "task-1",
      hackathonId: "hack-2",
      isRead: false,
      createdAt: new Date(baseMs - 3 * 3600000).toISOString(),
    },
    {
      id: "notif-3",
      type: "hackathon_updated",
      title: "Google Cloud GenAI Exchange shortlisted",
      body: "Application status moved to Shortlisted.",
      entityType: "hackathon",
      entityId: "hack-2",
      hackathonId: "hack-2",
      isRead: true,
      createdAt: new Date(baseMs - 22 * 3600000).toISOString(),
    },
  ];

  return {
    currentUserId: "mem-1",
    theme: "light",
    teamName: "Calyx Core",
    inviteCodePreview: "CLX-8842-PROD",
    teams: [],
    members,
    hackathons,
    milestones,
    tasks,
    activities,
    notifications,
  };
}

interface CalyxContextValue extends CalyxState {
  nowMs: number | null;
  currentMember: TeamMember | undefined;
  unreadCount: number;
  toggleTheme: () => void;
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
const STORAGE_KEY = "calyx_workspace_v1";

export function CalyxStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CalyxState>(createInitialState);
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state, hydrated]);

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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  return (
    <CalyxContext.Provider
      value={{
        ...state,
        nowMs,
        currentMember,
        unreadCount,
        toggleTheme,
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
