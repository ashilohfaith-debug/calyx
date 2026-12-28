#!/usr/bin/env node
/**
 * Daily Calyx Reminder Digest (GitHub Actions -> Cloud Firestore -> ntfy).
 *
 * Checks Asia/Kolkata (IST) dates for:
 *   - Pending milestones (overdue, 0d, 1d, 3d, 7d away)
 *   - Open tasks (overdue, due today, due tomorrow)
 *   - Scheduled meetings (today or tomorrow)
 *
 * Usage:
 *   node scripts/send-daily-reminders.mjs [--dry-run]
 */

import fs from "node:fs";
import path from "node:path";
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  setDoc,
} from "firebase/firestore";

const TEAM_ID = "calyx-core";
const APP_TIMEZONE = "Asia/Kolkata";
const MILESTONE_WINDOWS = new Set([7, 3, 1, 0]);
const DRY_RUN = process.argv.includes("--dry-run");

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function getISTDateOnly(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function diffDaysIST(targetDateOnly, todayDateOnly) {
  if (!targetDateOnly || typeof targetDateOnly !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDateOnly.trim());
  if (!match) return null;
  const [ty, tm, td] = todayDateOnly.split("-").map(Number);
  const dy = Number(match[1]);
  const dm = Number(match[2]);
  const dd = Number(match[3]);
  const todayUTC = Date.UTC(ty, tm - 1, td);
  const targetUTC = Date.UTC(dy, dm - 1, dd);
  return Math.round((targetUTC - todayUTC) / (1000 * 60 * 60 * 24));
}

function formatDayLabel(days) {
  if (days < 0) {
    const n = Math.abs(days);
    return `${n} ${n === 1 ? "day" : "days"} overdue`;
  }
  if (days === 0) return "Today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

function getISTSlotLabel(date = new Date()) {
  const hourStr = new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const hour = Number(hourStr);
  return hour >= 15 ? "Evening Update (6:00 PM IST)" : "Morning Update (8:30 AM IST)";
}

async function main() {
  loadEnvLocal();

  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
    throw new Error(
      "Missing Firebase env vars (NEXT_PUBLIC_FIREBASE_API_KEY, PROJECT_ID, APP_ID)."
    );
  }

  const ntfyTopic = (process.env.NTFY_TOPIC || "").trim();
  const ntfyServer = (process.env.NTFY_SERVER || "https://ntfy.sh")
    .trim()
    .replace(/\/+$/, "");

  if (!DRY_RUN && !ntfyTopic) {
    throw new Error("Missing NTFY_TOPIC secret. Set it in GitHub Actions Secrets.");
  }

  const databaseId = (process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || "default").trim();
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app, databaseId);

  const cred = await signInAnonymously(auth);
  const uid = cred.user.uid;

  // Register bot membership so existing Firestore rules allow read access.
  await setDoc(
    doc(db, "teams", TEAM_ID, "members", uid),
    {
      id: uid,
      displayName: "Calyx Reminder Bot",
      role: "Builder",
      avatarInitials: "CR",
      accentColor: "#5BB5C0",
      joinedAt: new Date().toISOString(),
      isActive: true,
      fcmEnabled: false,
      isBot: true,
    },
    { merge: true }
  );

  const todayIST = getISTDateOnly();
  const parentsSnap = await getDocs(collection(db, "teams", TEAM_ID, "hackathons"));
  const tasksSnap = await getDocs(collection(db, "teams", TEAM_ID, "tasks"));

  const milestoneAlerts = [];
  const meetingAlerts = [];
  const taskAlerts = [];

  for (const parentDoc of parentsSnap.docs) {
    const data = parentDoc.data();
    if (data.kind === "meeting") {
      if (data.status === "scheduled") {
        const days = diffDaysIST(data.dateOnly, todayIST);
        if (days !== null && (days === 0 || days === 1)) {
          const timePart = data.timeIST ? ` at ${data.timeIST} IST` : "";
          meetingAlerts.push({
            days,
            line: `• ${data.title} (${formatDayLabel(days)}${timePart})`,
          });
        }
      }
      continue;
    }

    if (data.kind === "research" || data.kind === "config") {
      continue;
    }

    const msSnap = await getDocs(
      collection(db, "teams", TEAM_ID, "hackathons", parentDoc.id, "milestones")
    );
    for (const msDoc of msSnap.docs) {
      const ms = msDoc.data();
      if (ms.status !== "pending") continue;
      const targetDate = ms.isAllDay
        ? ms.dateOnly
        : ms.dueAt
        ? getISTDateOnly(new Date(ms.dueAt))
        : ms.dateOnly;
      const days = diffDaysIST(targetDate, todayIST);
      if (days !== null && (days < 0 || MILESTONE_WINDOWS.has(days))) {
        milestoneAlerts.push({
          days,
          line: `• ${formatDayLabel(days)} — ${ms.title}`,
        });
      }
    }
  }

  for (const taskDoc of tasksSnap.docs) {
    const task = taskDoc.data();
    if (task.status === "Completed") continue;
    const days = diffDaysIST(task.dueDateOnly, todayIST);
    if (days !== null && days <= 1) {
      const priority = task.priority ? ` [${task.priority}]` : "";
      taskAlerts.push({
        days,
        line: `• ${task.title}${priority} — ${formatDayLabel(days)}`,
      });
    }
  }

  milestoneAlerts.sort((a, b) => a.days - b.days);
  meetingAlerts.sort((a, b) => a.days - b.days);
  taskAlerts.sort((a, b) => a.days - b.days);

  const sections = [];
  if (milestoneAlerts.length > 0) {
    sections.push(`Deadlines\n${milestoneAlerts.map((x) => x.line).join("\n")}`);
  }
  if (meetingAlerts.length > 0) {
    sections.push(`Meetings\n${meetingAlerts.map((x) => x.line).join("\n")}`);
  }
  if (taskAlerts.length > 0) {
    sections.push(`Tasks\n${taskAlerts.map((x) => x.line).join("\n")}`);
  }

  if (sections.length === 0) {
    console.log(`[${todayIST} IST] No due deadlines, meetings, or tasks. Skipping push.`);
    process.exit(0);
  }

  const hasUrgent =
    milestoneAlerts.some((x) => x.days <= 0) ||
    taskAlerts.some((x) => x.days <= 0) ||
    meetingAlerts.some((x) => x.days === 0);

  const title = `Calyx ${getISTSlotLabel()} — ${todayIST}`;
  const body = sections.join("\n\n");

  if (DRY_RUN) {
    console.log("--- DRY RUN (not sent) ---");
    console.log(`Title: ${title}`);
    console.log(body);
    process.exit(0);
  }

  const res = await fetch(`${ntfyServer}/${encodeURIComponent(ntfyTopic)}`, {
    method: "POST",
    headers: {
      Title: title,
      Priority: hasUrgent ? "high" : "default",
      Tags: hasUrgent ? "rotating_light,calendar" : "calendar",
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ntfy returned HTTP ${res.status}: ${errText}`);
  }

  console.log(
    `OK sent ntfy digest (${milestoneAlerts.length} deadlines, ${meetingAlerts.length} meetings, ${taskAlerts.length} tasks).`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Daily reminder script failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
