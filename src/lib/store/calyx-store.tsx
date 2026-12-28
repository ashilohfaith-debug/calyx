"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged, signInAnonymously, signOut } from "firebase/auth";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type FieldValue,
  type Unsubscribe,
} from "firebase/firestore";
import { verifyLocalAccount } from "@/lib/auth/local-accounts";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase/client";
import type {
  ActivityItem,
  ApplicationStatus,
  Hackathon,
  LifecycleStatus,
  Meeting,
  Milestone,
  MilestoneStatus,
  NotificationItem,
  ResearchEntry,
  Task,
  TaskPriority,
  TaskStatus,
  Team,
  TeamMember,
} from "@/types/calyx";

export type SyncStatus = "local" | "connecting" | "live" | "error";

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
  meetings: Meeting[];
  research: ResearchEntry[];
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
    meetings: [],
    research: [],
    activities: [],
    notifications: [],
  };
}

interface CalyxContextValue extends CalyxState {
  nowMs: number | null;
  authReady: boolean;
  activeUsername: string | null;
  syncStatus: SyncStatus;
  syncError: string | null;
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
  updateHackathon: (
    id: string,
    updates: Partial<Omit<Hackathon, "id" | "createdBy" | "createdAt">>
  ) => void;
  deleteHackathon: (id: string) => void;
  updateHackathonStatuses: (
    id: string,
    updates: {
      lifecycleStatus?: LifecycleStatus;
      applicationStatus?: ApplicationStatus;
    }
  ) => void;
  addMilestone: (
    data: Omit<Milestone, "id" | "createdBy" | "createdAt" | "updatedAt">
  ) => void;
  updateMilestone: (
    id: string,
    updates: Partial<Omit<Milestone, "id" | "createdBy" | "createdAt">>
  ) => void;
  deleteMilestone: (id: string) => void;
  updateMilestoneStatus: (id: string, status: MilestoneStatus) => void;
  addTask: (
    data: Omit<Task, "id" | "createdBy" | "createdAt" | "updatedAt">
  ) => void;
  updateTask: (
    id: string,
    updates: Partial<Omit<Task, "id" | "createdBy" | "createdAt">>
  ) => void;
  deleteTask: (id: string) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  updateTaskPriority: (id: string, priority: TaskPriority) => void;
  addMeeting: (
    data: Omit<Meeting, "id" | "createdBy" | "createdAt" | "updatedAt">
  ) => string;
  updateMeeting: (
    id: string,
    updates: Partial<Omit<Meeting, "id" | "createdBy" | "createdAt">>
  ) => void;
  deleteMeeting: (id: string) => void;
  addResearch: (
    data: Omit<ResearchEntry, "id" | "createdBy" | "createdAt" | "updatedAt">
  ) => string;
  updateResearch: (
    id: string,
    updates: Partial<Omit<ResearchEntry, "id" | "createdBy" | "createdAt">>
  ) => void;
  deleteResearch: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toggleFcmPreference: () => void;
  regenerateInviteCode: () => void;
  resetDemoWorkspace: () => void;
}

const CalyxContext = createContext<CalyxContextValue | null>(null);
const ACTIVE_USER_KEY = "calyx_active_user_v1";
const THEME_KEY = "calyx_theme_v1";
const TEAM_ID = "calyx-core";

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      out[key as keyof T] = value as T[keyof T];
    }
  }
  return out;
}

function toUpdatePayload(
  obj: Record<string, unknown>
): Record<string, unknown | FieldValue> {
  const out: Record<string, unknown | FieldValue> = {};
  for (const [key, value] of Object.entries(obj)) {
    out[key] = value === undefined ? deleteField() : value;
  }
  return out;
}

function getReadableError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Unknown Firestore error";
}

interface FirestoreTeamDoc extends Team {
  kind: "team";
}
interface FirestoreMeetingDoc extends Meeting {
  kind: "meeting";
}
interface FirestoreResearchDoc extends ResearchEntry {
  kind: "research";
}
interface FirestoreConfigDoc {
  kind: "config";
  inviteCodePreview?: string;
  updatedAt?: string;
}

type FirestoreHackathonDoc =
  | (Hackathon & { kind?: "hackathon" })
  | FirestoreTeamDoc
  | FirestoreMeetingDoc
  | FirestoreResearchDoc
  | FirestoreConfigDoc;

export function CalyxStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<CalyxState>(createInitialState);
  const [activeUsername, setActiveUsername] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isFirebaseConfigured ? "connecting" : "local"
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);

  const milestoneUnsubsRef = useRef<Map<string, Unsubscribe>>(new Map());
  const milestonesByParentRef = useRef<Map<string, Milestone[]>>(new Map());

  const reportError = useCallback((context: string, err: unknown) => {
    const message = getReadableError(err);
    console.error(`[Calyx Firestore] ${context}:`, err);
    setSyncStatus("error");
    setSyncError(`${context}: ${message}`);
  }, []);

  const ensureFirebaseMember = useCallback(
    async (
      username: string,
      displayName: string,
      initials: string,
      color: string,
      role: TeamMember["role"] = "Builder"
    ): Promise<string | null> => {
      if (!auth || !db || !isFirebaseConfigured) return null;
      setSyncStatus("connecting");
      setSyncError(null);
      try {
        let uid = auth.currentUser?.uid ?? null;
        if (!uid) {
          const cred = await signInAnonymously(auth);
          uid = cred.user.uid;
        }
        const memberRef = doc(db, "teams", TEAM_ID, "members", uid);
        const now = new Date().toISOString();
        await setDoc(
          memberRef,
          {
            id: uid,
            username,
            displayName,
            role,
            avatarInitials: initials,
            accentColor: color,
            joinedAt: now,
            isActive: true,
          },
          { merge: true }
        );
        setFirebaseUid(uid);
        setState((prev) => ({ ...prev, currentUserId: uid }));
        return uid;
      } catch (err) {
        reportError("Auth/Member setup failed", err);
        return null;
      }
    },
    [reportError]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
      try {
        const savedTheme = localStorage.getItem(THEME_KEY);
        if (savedTheme === "dark" || savedTheme === "light") {
          setState((prev) => ({ ...prev, theme: savedTheme }));
        }
        const savedUser = localStorage.getItem(ACTIVE_USER_KEY);
        if (savedUser) {
          setActiveUsername(savedUser);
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
      localStorage.setItem(THEME_KEY, state.theme);
    } catch {
      // ignore storage errors
    }
  }, [state.theme, hydrated]);

  useEffect(() => {
    if (!hydrated || !activeUsername || !auth || !db || !isFirebaseConfigured) {
      return;
    }

    const account = verifyLocalAccount(activeUsername, "123");
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        void ensureFirebaseMember(
          activeUsername,
          account?.displayName ?? activeUsername,
          account?.initials ?? activeUsername.slice(0, 2).toUpperCase(),
          account?.color ?? "#5BB5C0",
          "Builder"
        );
      } else if (account) {
        void ensureFirebaseMember(
          account.username,
          account.displayName,
          account.initials,
          account.color,
          "Builder"
        );
      }
    });

    return () => unsubscribe();
  }, [hydrated, activeUsername, ensureFirebaseMember]);

  useEffect(() => {
    if (!firebaseUid || !db || !isFirebaseConfigured) {
      return;
    }

    const activeDb = db;
    const milestoneUnsubs = milestoneUnsubsRef.current;
    const milestonesByParent = milestonesByParentRef.current;
    const unsubs: Unsubscribe[] = [];

    const syncMergedMilestones = () => {
      const merged: Milestone[] = [];
      for (const list of milestonesByParent.values()) {
        merged.push(...list);
      }
      setState((prev) => ({ ...prev, milestones: merged }));
    };

    const membersRef = collection(activeDb, "teams", TEAM_ID, "members");
    unsubs.push(
      onSnapshot(
        membersRef,
        (snap) => {
          const members = snap.docs
            .map((d) => ({
              ...(d.data() as TeamMember),
              id: d.id,
            }))
            .filter(
              (m) =>
                !m.isBot &&
                m.displayName !== "Calyx CLI" &&
                m.displayName !== "Calyx Reminder Bot"
            );
          setState((prev) => ({ ...prev, members }));
          setSyncStatus("live");
          setSyncError(null);
        },
        (err) => reportError("Members listener failed", err)
      )
    );

    const hackathonsRef = collection(activeDb, "teams", TEAM_ID, "hackathons");
    unsubs.push(
      onSnapshot(
        hackathonsRef,
        (snap) => {
          const hackathons: Hackathon[] = [];
          const teams: Team[] = [];
          const meetings: Meeting[] = [];
          const research: ResearchEntry[] = [];
          let inviteCodeFromDb: string | undefined;
          const activeParentIds = new Set<string>();

          for (const d of snap.docs) {
            const raw = d.data() as FirestoreHackathonDoc;
            if (raw.kind === "config") {
              if (typeof raw.inviteCodePreview === "string") {
                inviteCodeFromDb = raw.inviteCodePreview;
              }
              continue;
            }
            if (raw.kind === "team") {
              activeParentIds.add(d.id);
              teams.push({
                id: d.id,
                name: raw.name,
                deadlineTitle: raw.deadlineTitle,
                deadlineDate: raw.deadlineDate,
                description: raw.description,
                members: Array.isArray(raw.members) ? raw.members : [],
                createdAt: raw.createdAt,
              });
            } else if (raw.kind === "meeting") {
              meetings.push({
                ...(raw as Meeting),
                id: d.id,
                attendees: Array.isArray(raw.attendees) ? raw.attendees : [],
                actionItems: Array.isArray(raw.actionItems)
                  ? raw.actionItems
                  : [],
              });
            } else if (raw.kind === "research") {
              research.push({
                ...(raw as ResearchEntry),
                id: d.id,
                tags: Array.isArray(raw.tags) ? raw.tags : [],
              });
            } else {
              activeParentIds.add(d.id);
              hackathons.push({ ...(raw as Hackathon), id: d.id });
            }

            if (
              activeParentIds.has(d.id) &&
              !milestoneUnsubs.has(d.id)
            ) {
              const msRef = collection(
                activeDb,
                "teams",
                TEAM_ID,
                "hackathons",
                d.id,
                "milestones"
              );
              const unsubMs = onSnapshot(
                msRef,
                (msSnap) => {
                  const list = msSnap.docs.map((msDoc) => ({
                    ...(msDoc.data() as Milestone),
                    id: msDoc.id,
                    hackathonId: d.id,
                  }));
                  milestonesByParent.set(d.id, list);
                  syncMergedMilestones();
                },
                (err) => reportError("Milestones listener failed", err)
              );
              milestoneUnsubs.set(d.id, unsubMs);
            }
          }

          for (const [parentId, unsub] of milestoneUnsubs.entries()) {
            if (!activeParentIds.has(parentId)) {
              unsub();
              milestoneUnsubs.delete(parentId);
              milestonesByParent.delete(parentId);
            }
          }
          syncMergedMilestones();

          hackathons.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          teams.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          meetings.sort((a, b) => b.dateOnly.localeCompare(a.dateOnly));
          research.sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return b.dateOnly.localeCompare(a.dateOnly);
          });

          setState((prev) => ({
            ...prev,
            hackathons,
            teams,
            meetings,
            research,
            ...(inviteCodeFromDb !== undefined
              ? { inviteCodePreview: inviteCodeFromDb }
              : {}),
          }));
          setSyncStatus("live");
        },
        (err) => reportError("Workspace listener failed", err)
      )
    );

    const tasksRef = collection(activeDb, "teams", TEAM_ID, "tasks");
    unsubs.push(
      onSnapshot(
        tasksRef,
        (snap) => {
          const tasks = snap.docs
            .map((d) => ({ ...(d.data() as Task), id: d.id }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setState((prev) => ({ ...prev, tasks }));
          setSyncStatus("live");
        },
        (err) => reportError("Tasks listener failed", err)
      )
    );

    const activitiesRef = collection(activeDb, "teams", TEAM_ID, "activities");
    unsubs.push(
      onSnapshot(
        activitiesRef,
        (snap) => {
          const activities = snap.docs
            .map((d) => ({ ...(d.data() as ActivityItem), id: d.id }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setState((prev) => ({ ...prev, activities }));
        },
        (err) => reportError("Activities listener failed", err)
      )
    );

    const notificationsRef = collection(
      activeDb,
      "teams",
      TEAM_ID,
      "members",
      firebaseUid,
      "notifications"
    );
    unsubs.push(
      onSnapshot(
        notificationsRef,
        (snap) => {
          const notifications = snap.docs
            .map((d) => ({ ...(d.data() as NotificationItem), id: d.id }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setState((prev) => ({ ...prev, notifications }));
        },
        (err) => reportError("Notifications listener failed", err)
      )
    );

    return () => {
      for (const unsub of unsubs) unsub();
      for (const unsub of milestoneUnsubs.values()) unsub();
      milestoneUnsubs.clear();
      milestonesByParent.clear();
    };
  }, [firebaseUid, reportError]);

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

    try {
      localStorage.setItem(ACTIVE_USER_KEY, account.username);
    } catch {
      // ignore storage errors
    }

    setActiveUsername(account.username);
    if (isFirebaseConfigured && auth && db) {
      void ensureFirebaseMember(
        account.username,
        account.displayName,
        account.initials,
        account.color,
        "Builder"
      );
    } else {
      const localMember: TeamMember = {
        id: `user-${account.username}`,
        displayName: account.displayName,
        role: "Builder",
        avatarInitials: account.initials,
        accentColor: account.color,
        joinedAt: new Date().toISOString(),
        isActive: true,
        fcmEnabled: false,
      };
      setState((prev) => ({
        ...prev,
        currentUserId: localMember.id,
        members: prev.members.some((m) => m.id === localMember.id)
          ? prev.members
          : [...prev.members, localMember],
      }));
    }

    return { ok: true };
  };

  const logout = () => {
    try {
      localStorage.removeItem(ACTIVE_USER_KEY);
    } catch {
      // ignore
    }
    if (auth) {
      void signOut(auth).catch(() => {});
    }
    setActiveUsername(null);
    setFirebaseUid(null);
    setState((prev) => ({
      ...createInitialState(),
      theme: prev.theme,
    }));
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  };

  const currentMember = state.members.find((m) => m.id === state.currentUserId);
  const unreadCount = state.notifications.filter((n) => !n.isRead).length;

  const pushActivityLocal = (
    prev: CalyxState,
    entry: Omit<ActivityItem, "id" | "actorId" | "actorName" | "createdAt">
  ): ActivityItem[] => {
    const actor =
      prev.members.find((m) => m.id === prev.currentUserId) ?? prev.members[0];
    const nextItem: ActivityItem = {
      id: `act-${Date.now()}`,
      actorId: actor?.id ?? "unknown",
      actorName: actor?.displayName ?? "Team Member",
      createdAt: new Date().toISOString(),
      ...entry,
    };
    return [nextItem, ...prev.activities].slice(0, 40);
  };

  const joinWorkspace = (
    displayName: string,
    role: TeamMember["role"] = "Builder"
  ) => {
    const trimmed = displayName.trim();
    if (!trimmed) return;
    const initials =
      trimmed
        .split(/\s+/)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2) || "CX";
    if (isFirebaseConfigured && auth && db) {
      void ensureFirebaseMember(
        trimmed.toLowerCase(),
        trimmed,
        initials,
        "#5BB5C0",
        role
      );
      return;
    }
    setState((prev) => {
      const existing = prev.members.find(
        (m) => m.displayName.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        return { ...prev, currentUserId: existing.id };
      }
      const newMember: TeamMember = {
        id: `mem-${Date.now()}`,
        displayName: trimmed,
        role,
        avatarInitials: initials,
        accentColor: "#5BB5C0",
        joinedAt: new Date().toISOString(),
        isActive: true,
        fcmEnabled: false,
      };
      return {
        ...prev,
        currentUserId: newMember.id,
        members: [...prev.members, newMember],
      };
    });
  };

  const createTeamWithDeadline: CalyxContextValue["createTeamWithDeadline"] = (
    data
  ) => {
    const ts = Date.now();
    const teamId = `team-${ts}`;
    const milestoneId = `ms-${ts}`;
    const now = new Date().toISOString();
    const createdBy = state.currentUserId ?? firebaseUid ?? "member";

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
      createdBy,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      teams: [newTeam, ...prev.teams],
      milestones: [...prev.milestones, newMilestone],
      activities: pushActivityLocal(prev, {
        actionType: "deadline_updated",
        entityType: "milestone",
        entityId: milestoneId,
        summary: `Created team '${data.name}' with deadline '${data.deadlineTitle}' (${data.deadlineDate})`,
      }),
    }));

    if (db && firebaseUid) {
      const batch = writeBatch(db);
      const teamDocRef = doc(db, "teams", TEAM_ID, "hackathons", teamId);
      const msDocRef = doc(
        db,
        "teams",
        TEAM_ID,
        "hackathons",
        teamId,
        "milestones",
        milestoneId
      );
      batch.set(
        teamDocRef,
        stripUndefined({ ...newTeam, kind: "team" as const })
      );
      batch.set(msDocRef, stripUndefined({ ...newMilestone }));
      void batch.commit().catch((err) => reportError("Create team failed", err));
    }
  };

  const notifyTeam = useCallback(
    (payload: {
      title: string;
      body: string;
      tags?: string;
      priority?: "low" | "default" | "high" | "urgent";
      clickUrl?: string;
    }) => {
      if (typeof window === "undefined") return;
      void fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {});
    },
    []
  );

  const addHackathon: CalyxContextValue["addHackathon"] = (data) => {
    const ts = Date.now();
    const id = `hack-${ts}`;
    const now = new Date().toISOString();
    const createdBy = state.currentUserId ?? firebaseUid ?? "member";
    const newHackathon: Hackathon = {
      ...data,
      id,
      createdBy,
      createdAt: now,
      updatedAt: now,
    };

    const autoMilestones: Milestone[] = [];
    if (data.registrationDeadline) {
      autoMilestones.push({
        id: `ms-reg-${ts}`,
        hackathonId: id,
        title: `${data.name}: Registration Deadline`,
        description: data.registrationFee
          ? `Fee: ${data.registrationFee}`
          : "Registration closes",
        isAllDay: true,
        dateOnly: data.registrationDeadline,
        status: "pending",
        reminderOffsets: [7, 3, 1, 0],
        createdBy,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (data.pptDeadline) {
      autoMilestones.push({
        id: `ms-ppt-${ts + 1}`,
        hackathonId: id,
        title: `${data.name}: PPT / Deck Submission`,
        description: `Submit PPT / abstract for ${data.name}`,
        isAllDay: true,
        dateOnly: data.pptDeadline,
        status: "pending",
        reminderOffsets: [7, 3, 1, 0],
        createdBy,
        createdAt: now,
        updatedAt: now,
      });
    }

    setState((prev) => ({
      ...prev,
      hackathons: [newHackathon, ...prev.hackathons],
      milestones: [...prev.milestones, ...autoMilestones],
      activities: pushActivityLocal(prev, {
        actionType: "hackathon_added",
        entityType: "hackathon",
        entityId: id,
        summary: `Added ${data.name} (${data.lifecycleStatus})`,
      }),
    }));

    if (db && firebaseUid) {
      const batch = writeBatch(db);
      batch.set(
        doc(db, "teams", TEAM_ID, "hackathons", id),
        stripUndefined({ ...newHackathon, kind: "hackathon" as const })
      );
      for (const ms of autoMilestones) {
        batch.set(
          doc(db, "teams", TEAM_ID, "hackathons", id, "milestones", ms.id),
          stripUndefined({ ...ms })
        );
      }
      void batch.commit().catch((err) => reportError("Add hackathon failed", err));
    }

    const lines = [
      `Event: ${data.eventStartAt}${data.eventEndAt && data.eventEndAt !== data.eventStartAt ? ` to ${data.eventEndAt}` : ""}`,
      data.registrationDeadline ? `Reg Deadline: ${data.registrationDeadline}` : null,
      data.pptDeadline ? `PPT Deadline: ${data.pptDeadline}` : null,
      data.registrationFee ? `Fee: ${data.registrationFee}` : null,
      data.prizeInfo ? `Prize: ${data.prizeInfo}` : null,
    ].filter(Boolean);

    notifyTeam({
      title: `New Hackathon: ${data.name}`,
      body: lines.join("\n"),
      tags: "trophy,calendar",
      priority: "default",
      clickUrl: `https://calyx-alpha-taupe.vercel.app/hackathons/${id}`,
    });

    return id;
  };

  const updateHackathon: CalyxContextValue["updateHackathon"] = (
    id,
    updates
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      hackathons: prev.hackathons.map((h) =>
        h.id === id ? { ...h, ...updates, updatedAt: now } : h
      ),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", id);
      void updateDoc(ref, toUpdatePayload({ ...updates, updatedAt: now })).catch(
        (err) => reportError("Update hackathon failed", err)
      );
    }
  };

  const deleteHackathon: CalyxContextValue["deleteHackathon"] = (id) => {
    setState((prev) => ({
      ...prev,
      hackathons: prev.hackathons.filter((h) => h.id !== id),
      milestones: prev.milestones.filter((m) => m.hackathonId !== id),
    }));
    if (db && firebaseUid) {
      const activeDb = db;
      const parentRef = doc(activeDb, "teams", TEAM_ID, "hackathons", id);
      const msColRef = collection(
        activeDb,
        "teams",
        TEAM_ID,
        "hackathons",
        id,
        "milestones"
      );
      void getDocs(msColRef)
        .then(async (snap) => {
          const batch = writeBatch(activeDb);
          for (const msDoc of snap.docs) {
            batch.delete(msDoc.ref);
          }
          batch.delete(parentRef);
          await batch.commit();
        })
        .catch(() =>
          deleteDoc(parentRef).catch((err) =>
            reportError("Delete hackathon failed", err)
          )
        );
    }
  };

  const updateHackathonStatuses: CalyxContextValue["updateHackathonStatuses"] =
    (id, updates) => {
      updateHackathon(id, updates);
    };

  const addMilestone: CalyxContextValue["addMilestone"] = (data) => {
    const id = `ms-${Date.now()}`;
    const now = new Date().toISOString();
    const createdBy = state.currentUserId ?? firebaseUid ?? "member";
    const newMilestone: Milestone = {
      ...data,
      id,
      createdBy,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      milestones: [...prev.milestones, newMilestone],
      activities: pushActivityLocal(prev, {
        actionType: "deadline_updated",
        entityType: "milestone",
        entityId: id,
        summary: `Added milestone '${data.title}'`,
      }),
    }));

    if (db && firebaseUid) {
      const ref = doc(
        db,
        "teams",
        TEAM_ID,
        "hackathons",
        data.hackathonId,
        "milestones",
        id
      );
      void setDoc(ref, stripUndefined({ ...newMilestone })).catch((err) =>
        reportError("Add milestone failed", err)
      );
    }
  };

  const updateMilestone: CalyxContextValue["updateMilestone"] = (
    id,
    updates
  ) => {
    const target = state.milestones.find((m) => m.id === id);
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) =>
        m.id === id ? { ...m, ...updates, updatedAt: now } : m
      ),
    }));
    if (db && firebaseUid && target) {
      const ref = doc(
        db,
        "teams",
        TEAM_ID,
        "hackathons",
        target.hackathonId,
        "milestones",
        id
      );
      void updateDoc(ref, toUpdatePayload({ ...updates, updatedAt: now })).catch(
        (err) => reportError("Update milestone failed", err)
      );
    }
  };

  const deleteMilestone: CalyxContextValue["deleteMilestone"] = (id) => {
    const target = state.milestones.find((m) => m.id === id);
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== id),
    }));
    if (db && firebaseUid && target) {
      const ref = doc(
        db,
        "teams",
        TEAM_ID,
        "hackathons",
        target.hackathonId,
        "milestones",
        id
      );
      void deleteDoc(ref).catch((err) =>
        reportError("Delete milestone failed", err)
      );
    }
  };

  const updateMilestoneStatus: CalyxContextValue["updateMilestoneStatus"] = (
    id,
    status
  ) => {
    updateMilestone(id, { status });
  };

  const addTask: CalyxContextValue["addTask"] = (data) => {
    const id = `task-${Date.now()}`;
    const now = new Date().toISOString();
    const createdBy = state.currentUserId ?? firebaseUid ?? "member";
    const newTask: Task = {
      ...data,
      id,
      createdBy,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));

    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "tasks", id);
      void setDoc(ref, stripUndefined({ ...newTask })).catch((err) =>
        reportError("Add task failed", err)
      );
    }
  };

  const updateTask: CalyxContextValue["updateTask"] = (id, updates) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: now } : t
      ),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "tasks", id);
      void updateDoc(ref, toUpdatePayload({ ...updates, updatedAt: now })).catch(
        (err) => reportError("Update task failed", err)
      );
    }
  };

  const deleteTask: CalyxContextValue["deleteTask"] = (id) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "tasks", id);
      void deleteDoc(ref).catch((err) =>
        reportError("Delete task failed", err)
      );
    }
  };

  const updateTaskStatus: CalyxContextValue["updateTaskStatus"] = (
    id,
    status
  ) => {
    updateTask(id, { status });
  };

  const updateTaskPriority: CalyxContextValue["updateTaskPriority"] = (
    id,
    priority
  ) => {
    updateTask(id, { priority });
  };

  const addMeeting: CalyxContextValue["addMeeting"] = (data) => {
    const id = `meet-${Date.now()}`;
    const now = new Date().toISOString();
    const createdBy = state.currentUserId ?? firebaseUid ?? "member";
    const newMeeting: Meeting = {
      ...data,
      id,
      createdBy,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      meetings: [newMeeting, ...prev.meetings].sort((a, b) =>
        b.dateOnly.localeCompare(a.dateOnly)
      ),
    }));

    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", id);
      void setDoc(
        ref,
        stripUndefined({ ...newMeeting, kind: "meeting" as const })
      ).catch((err) => reportError("Add meeting failed", err));
    }
    return id;
  };

  const updateMeeting: CalyxContextValue["updateMeeting"] = (id, updates) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      meetings: prev.meetings
        .map((m) => (m.id === id ? { ...m, ...updates, updatedAt: now } : m))
        .sort((a, b) => b.dateOnly.localeCompare(a.dateOnly)),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", id);
      void updateDoc(ref, toUpdatePayload({ ...updates, updatedAt: now })).catch(
        (err) => reportError("Update meeting failed", err)
      );
    }
  };

  const deleteMeeting: CalyxContextValue["deleteMeeting"] = (id) => {
    setState((prev) => ({
      ...prev,
      meetings: prev.meetings.filter((m) => m.id !== id),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", id);
      void deleteDoc(ref).catch((err) =>
        reportError("Delete meeting failed", err)
      );
    }
  };

  const addResearch: CalyxContextValue["addResearch"] = (data) => {
    const id = `res-${Date.now()}`;
    const now = new Date().toISOString();
    const createdBy = state.currentUserId ?? firebaseUid ?? "member";
    const newEntry: ResearchEntry = {
      ...data,
      id,
      createdBy,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      research: [newEntry, ...prev.research].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.dateOnly.localeCompare(a.dateOnly);
      }),
    }));

    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", id);
      void setDoc(
        ref,
        stripUndefined({ ...newEntry, kind: "research" as const })
      ).catch((err) => reportError("Add research failed", err));
    }
    return id;
  };

  const updateResearch: CalyxContextValue["updateResearch"] = (id, updates) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      research: prev.research
        .map((r) => (r.id === id ? { ...r, ...updates, updatedAt: now } : r))
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.dateOnly.localeCompare(a.dateOnly);
        }),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", id);
      void updateDoc(ref, toUpdatePayload({ ...updates, updatedAt: now })).catch(
        (err) => reportError("Update research failed", err)
      );
    }
  };

  const deleteResearch: CalyxContextValue["deleteResearch"] = (id) => {
    setState((prev) => ({
      ...prev,
      research: prev.research.filter((r) => r.id !== id),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", id);
      void deleteDoc(ref).catch((err) =>
        reportError("Delete research failed", err)
      );
    }
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
    if (db && firebaseUid) {
      const ref = doc(
        db,
        "teams",
        TEAM_ID,
        "members",
        firebaseUid,
        "notifications",
        id
      );
      void updateDoc(ref, {
        isRead: true,
        readAt: new Date().toISOString(),
      }).catch((err) => reportError("Mark notification read failed", err));
    }
  };

  const markAllNotificationsRead = () => {
    const unreadIds = state.notifications
      .filter((n) => !n.isRead)
      .map((n) => n.id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    if (db && firebaseUid && unreadIds.length > 0) {
      const batch = writeBatch(db);
      const now = new Date().toISOString();
      for (const id of unreadIds) {
        const ref = doc(
          db,
          "teams",
          TEAM_ID,
          "members",
          firebaseUid,
          "notifications",
          id
        );
        batch.update(ref, { isRead: true, readAt: now });
      }
      void batch
        .commit()
        .catch((err) => reportError("Mark all notifications read failed", err));
    }
  };

  const toggleFcmPreference = () => {
    const current = state.members.find((m) => m.id === state.currentUserId);
    const nextVal = !(current?.fcmEnabled ?? false);
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === prev.currentUserId ? { ...m, fcmEnabled: nextVal } : m
      ),
    }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "members", firebaseUid);
      void updateDoc(ref, { fcmEnabled: nextVal }).catch((err) =>
        reportError("Update push preference failed", err)
      );
    }
  };

  const regenerateInviteCode = () => {
    const num = Math.floor(1000 + Math.random() * 9000);
    const nextCode = `CLX-${num}-PROD`;
    setState((prev) => ({ ...prev, inviteCodePreview: nextCode }));
    if (db && firebaseUid) {
      const ref = doc(db, "teams", TEAM_ID, "hackathons", "workspace-config");
      void setDoc(
        ref,
        {
          kind: "config",
          inviteCodePreview: nextCode,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      ).catch((err) => reportError("Save invite code failed", err));
    }
  };

  const resetDemoWorkspace = () => {
    setState((prev) => ({
      ...createInitialState(),
      theme: prev.theme,
    }));
  };

  return (
    <CalyxContext.Provider
      value={{
        ...state,
        nowMs,
        authReady: hydrated,
        activeUsername,
        syncStatus,
        syncError,
        currentMember,
        unreadCount,
        toggleTheme,
        loginWithPassword,
        logout,
        joinWorkspace,
        createTeamWithDeadline,
        addHackathon,
        updateHackathon,
        deleteHackathon,
        updateHackathonStatuses,
        addMilestone,
        updateMilestone,
        deleteMilestone,
        updateMilestoneStatus,
        addTask,
        updateTask,
        deleteTask,
        updateTaskStatus,
        updateTaskPriority,
        addMeeting,
        updateMeeting,
        deleteMeeting,
        addResearch,
        updateResearch,
        deleteResearch,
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
