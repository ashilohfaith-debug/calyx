#!/usr/bin/env node
/**
 * Calyx CLI — Agent-friendly command-line interface for live Firestore updates.
 * Usage:
 *   npm run calyx -- research add --by kevin --date 2026-12-25 --title "..." --summary "..." [--link url] [--tags a,b]
 *   npm run calyx -- research list
 *   npm run calyx -- meet add --title "..." --date 2026-12-26 [--time 19:00] [--link url] [--attendees a,b] [--agenda "..."]
 *   npm run calyx -- meet summary <id> --summary "..." [--decisions "..."] [--actions "item1|item2"]
 *   npm run calyx -- task add --title "..." [--due 2026-12-28] [--priority Low|Medium|High|Urgent] [--description "..."]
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
  updateDoc,
} from "firebase/firestore";

const TEAM_ID = "calyx-core";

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

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = "true";
      }
    } else {
      positional.push(token);
    }
  }
  return { flags, positional };
}

function stripUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function getTodayIST() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

async function connectFirebase() {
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
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error(
      "Missing NEXT_PUBLIC_FIREBASE_* env vars. Ensure .env.local exists in the calyx root."
    );
  }
  const databaseId = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || "default";
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app, databaseId);
  const cred = await signInAnonymously(auth);
  const uid = cred.user.uid;
  await setDoc(
    doc(db, "teams", TEAM_ID, "members", uid),
    {
      id: uid,
      displayName: "Calyx CLI",
      role: "Builder",
      avatarInitials: "CL",
      accentColor: "#5BB5C0",
      joinedAt: new Date().toISOString(),
      isActive: true,
      fcmEnabled: false,
      isBot: true,
    },
    { merge: true }
  );
  return { db, uid };
}

function printHelp() {
  console.log(`Calyx CLI — Live Firestore commands for Kevin, Leela & Shiloh's agents

Commands:
  research add   --by <name> --title <title> --summary <text> [--date YYYY-MM-DD] [--link url] [--tags a,b]
  research list
  meet add       --title <title> --date YYYY-MM-DD [--time HH:MM] [--link url] [--attendees a,b] [--agenda text]
  meet summary   <meetingId> --summary <text> [--decisions text] [--actions "item1|item2"]
  task add       --title <title> [--due YYYY-MM-DD] [--priority Low|Medium|High|Urgent] [--description text]
`);
}

async function main() {
  const [group, action, ...rest] = process.argv.slice(2);
  if (!group || group === "--help" || group === "-h") {
    printHelp();
    process.exit(0);
  }

  const { flags, positional } = parseFlags(rest);
  const { db, uid } = await connectFirebase();
  const now = new Date().toISOString();

  if (group === "research" && action === "add") {
    if (!flags.title || !flags.summary) {
      throw new Error("research add requires --title and --summary");
    }
    const id = `res-${Date.now()}`;
    const entry = stripUndefined({
      id,
      kind: "research",
      dateOnly: flags.date || getTodayIST(),
      author: flags.by || "Team",
      title: flags.title,
      summary: flags.summary,
      sourceUrl: flags.link || undefined,
      tags: flags.tags
        ? flags.tags.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      pinned: flags.pin === "true",
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    });
    await setDoc(doc(db, "teams", TEAM_ID, "hackathons", id), entry);
    console.log(`OK research added: ${id} (${entry.dateOnly}) — ${entry.title}`);
    process.exit(0);
  }

  if (group === "research" && action === "list") {
    const snap = await getDocs(collection(db, "teams", TEAM_ID, "hackathons"));
    const items = snap.docs
      .map((d) => ({ ...d.data(), id: d.id }))
      .filter((d) => d.kind === "research")
      .sort((a, b) => String(b.dateOnly).localeCompare(String(a.dateOnly)));
    if (items.length === 0) {
      console.log("No research entries yet.");
    } else {
      for (const r of items) {
        console.log(`[${r.dateOnly}] ${r.author} — ${r.title} (${r.id})`);
      }
    }
    process.exit(0);
  }

  if (group === "meet" && action === "add") {
    if (!flags.title || !flags.date) {
      throw new Error("meet add requires --title and --date YYYY-MM-DD");
    }
    const id = `meet-${Date.now()}`;
    const meeting = stripUndefined({
      id,
      kind: "meeting",
      title: flags.title,
      dateOnly: flags.date,
      timeIST: flags.time || undefined,
      meetLink: flags.link || undefined,
      attendees: flags.attendees
        ? flags.attendees.split(",").map((s) => s.trim()).filter(Boolean)
        : ["Kevin", "Leela", "Shiloh"],
      agenda: flags.agenda || undefined,
      status: "scheduled",
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    });
    await setDoc(doc(db, "teams", TEAM_ID, "hackathons", id), meeting);
    console.log(`OK meeting scheduled: ${id} (${meeting.dateOnly}) — ${meeting.title}`);
    process.exit(0);
  }

  if (group === "meet" && action === "summary") {
    const id = positional[0];
    if (!id || !flags.summary) {
      throw new Error("meet summary requires <meetingId> and --summary");
    }
    const updates = stripUndefined({
      status: "completed",
      summary: flags.summary,
      decisions: flags.decisions || undefined,
      actionItems: flags.actions
        ? flags.actions.split("|").map((s) => s.trim()).filter(Boolean)
        : undefined,
      updatedAt: now,
    });
    await updateDoc(doc(db, "teams", TEAM_ID, "hackathons", id), updates);
    console.log(`OK meeting summary saved: ${id}`);
    process.exit(0);
  }

  if (group === "task" && action === "add") {
    if (!flags.title) {
      throw new Error("task add requires --title");
    }
    const id = `task-${Date.now()}`;
    const task = stripUndefined({
      id,
      title: flags.title,
      description: flags.description || "",
      dueDateOnly: flags.due || undefined,
      status: "To Do",
      priority: flags.priority || "Medium",
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    });
    await setDoc(doc(db, "teams", TEAM_ID, "tasks", id), task);
    console.log(`OK task added: ${id} — ${task.title}`);
    process.exit(0);
  }

  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error("Calyx CLI error:", err.message || err);
  process.exit(1);
});
