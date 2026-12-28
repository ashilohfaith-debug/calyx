#!/usr/bin/env node
/**
 * Calyx CLI — Agent-friendly command-line interface for live Firestore updates.
 *
 * Commands:
 *   npm run calyx -- hackathon inspect <url>
 *   npm run calyx -- hackathon add --name "..." --start YYYY-MM-DD [--end YYYY-MM-DD] [--organizer "..."] [--url "..."] [--mode online|offline|hybrid] [--location "..."] [--reg-open YYYY-MM-DD] [--reg-deadline YYYY-MM-DD] [--eligibility "..."] [--team-size "..."] [--prize "..."] [--description "..."] [--notes "..."] [--lifecycle Interested] [--app-status "Not Started"]
 *   npm run calyx -- hackathon list
 *   npm run calyx -- milestone add --hackathon <id> --title "..." --date YYYY-MM-DD [--time HH:MM] [--description "..."]
 *   npm run calyx -- research add --by kevin --date YYYY-MM-DD --title "..." --summary "..." [--link url] [--tags a,b]
 *   npm run calyx -- research list
 *   npm run calyx -- meet add --title "..." --date YYYY-MM-DD [--time HH:MM] [--link url] [--attendees a,b] [--agenda "..."]
 *   npm run calyx -- meet summary <id> --summary "..." [--decisions "..."] [--actions "item1|item2"]
 *   npm run calyx -- task add --title "..." [--due YYYY-MM-DD] [--priority Low|Medium|High|Urgent] [--description "..."]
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
const VALID_MODES = new Set(["online", "offline", "hybrid"]);
const VALID_LIFECYCLE = new Set([
  "Interested",
  "Evaluating",
  "Applied",
  "Registered",
  "In Progress",
  "Completed",
  "Withdrawn",
]);
const VALID_APP_STATUS = new Set([
  "Not Started",
  "Preparing Application",
  "Submitted",
  "Under Review",
  "Shortlisted",
  "Rejected",
  "Accepted",
]);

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

function assertDateOnly(value, flagName) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${flagName} must be YYYY-MM-DD (got "${value}")`);
  }
  return value;
}

function getSafeUrl(raw) {
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  throw new Error(`Invalid http(s) URL: "${raw}"`);
}

async function sendNtfyAlert({ title, body, tags = "trophy,calendar", priority = "default", clickUrl }) {
  const topic = (process.env.NTFY_TOPIC || "").trim();
  if (!topic) return false;
  const server = (process.env.NTFY_SERVER || "https://ntfy.sh")
    .trim()
    .replace(/\/+$/, "");
  const headers = {
    Title: title.slice(0, 120),
    Priority: priority,
    Tags: tags,
  };
  if (clickUrl && (clickUrl.startsWith("https://") || clickUrl.startsWith("http://"))) {
    headers.Click = clickUrl;
  }
  try {
    const res = await fetch(`${server}/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers,
      body: body.slice(0, 2000),
    });
    return res.ok;
  } catch {
    return false;
  }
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

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ");
}

function extractMeta(html, attrName, attrValue) {
  const re = new RegExp(
    `<meta[^>]*${attrName}=["']${attrValue}["'][^>]*content=["']([^"']*)["'][^>]*>|<meta[^>]*content=["']([^"']*)["'][^>]*${attrName}=["']${attrValue}["'][^>]*>`,
    "i"
  );
  const match = html.match(re);
  const value = match?.[1] ?? match?.[2] ?? "";
  return decodeHtmlEntities(value.trim());
}

async function inspectHackathonUrl(rawUrl) {
  const safeUrl = getSafeUrl(rawUrl);
  const res = await fetch(safeUrl, {
    headers: {
      "User-Agent": "CalyxCLI/1.0 (+https://calyx-alpha-taupe.vercel.app)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${safeUrl} (HTTP ${res.status})`);
  }
  const html = await res.text();

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = decodeHtmlEntities((titleMatch?.[1] ?? "").replace(/\s+/g, " ").trim());
  const ogTitle = extractMeta(html, "property", "og:title");
  const description =
    extractMeta(html, "property", "og:description") ||
    extractMeta(html, "name", "description");

  const jsonLdBlocks = [];
  const ldRe = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch;
  while ((ldMatch = ldRe.exec(html)) !== null) {
    try {
      jsonLdBlocks.push(JSON.parse(ldMatch[1].trim()));
    } catch {
      // ignore invalid JSON-LD
    }
  }

  const cleanText = decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  ).slice(0, 2800);

  const output = {
    url: safeUrl,
    title: ogTitle || title,
    description,
    structuredData: jsonLdBlocks.slice(0, 3),
    textPreview: cleanText,
  };
  console.log(JSON.stringify(output, null, 2));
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

Hackathons:
  hackathon inspect <url>
  hackathon list
  hackathon add     --name <name> --start YYYY-MM-DD [--end YYYY-MM-DD]
                    [--organizer text] [--url https://...] [--mode online|offline|hybrid]
                    [--location text] [--reg-open YYYY-MM-DD] [--reg-deadline YYYY-MM-DD]
                    [--ppt-deadline YYYY-MM-DD] [--fee text]
                    [--eligibility text] [--team-size text] [--prize text]
                    [--description text] [--notes text]
                    [--lifecycle Interested|Evaluating|Applied|Registered|In Progress|Completed|Withdrawn]
                    [--app-status "Not Started|Preparing Application|Submitted|Under Review|Shortlisted|Rejected|Accepted"]

Milestones:
  milestone add     --hackathon <id> --title <title> --date YYYY-MM-DD [--time HH:MM] [--description text]

Research & Meetings & Tasks:
  research add      --by <name> --title <title> --summary <text> [--date YYYY-MM-DD] [--link url] [--tags a,b]
  research list
  meet add          --title <title> --date YYYY-MM-DD [--time HH:MM] [--link url] [--attendees a,b] [--agenda text]
  meet summary      <meetingId> --summary <text> [--decisions text] [--actions "item1|item2"]
  task add          --title <title> [--due YYYY-MM-DD] [--priority Low|Medium|High|Urgent] [--description text]
`);
}

async function main() {
  const [group, action, ...rest] = process.argv.slice(2);
  if (!group || group === "--help" || group === "-h") {
    printHelp();
    process.exit(0);
  }

  const { flags, positional } = parseFlags(rest);

  // Local read-only web fetch (no Firebase auth needed)
  if (group === "hackathon" && action === "inspect") {
    const targetUrl = positional[0] || flags.url;
    if (!targetUrl) {
      throw new Error("hackathon inspect requires a URL");
    }
    await inspectHackathonUrl(targetUrl);
    process.exit(0);
  }

  const { db, uid } = await connectFirebase();
  const now = new Date().toISOString();

  if (group === "hackathon" && action === "add") {
    if (!flags.name || !flags.start) {
      throw new Error("hackathon add requires --name and --start YYYY-MM-DD");
    }
    const start = assertDateOnly(flags.start, "--start");
    const end = flags.end ? assertDateOnly(flags.end, "--end") : start;
    if (end < start) {
      throw new Error(`--end (${end}) cannot be earlier than --start (${start})`);
    }
    const mode = (flags.mode || "online").toLowerCase();
    if (!VALID_MODES.has(mode)) {
      throw new Error(`--mode must be online, offline, or hybrid (got "${mode}")`);
    }
    const lifecycleStatus = flags.lifecycle || "Interested";
    if (!VALID_LIFECYCLE.has(lifecycleStatus)) {
      throw new Error(`Invalid --lifecycle "${lifecycleStatus}"`);
    }
    const applicationStatus = flags["app-status"] || "Not Started";
    if (!VALID_APP_STATUS.has(applicationStatus)) {
      throw new Error(`Invalid --app-status "${applicationStatus}"`);
    }

    const id = `hack-${Date.now()}`;
    const regDeadline = flags["reg-deadline"]
      ? assertDateOnly(flags["reg-deadline"], "--reg-deadline")
      : undefined;
    const pptDeadline = flags["ppt-deadline"]
      ? assertDateOnly(flags["ppt-deadline"], "--ppt-deadline")
      : undefined;
    const hackathon = stripUndefined({
      id,
      kind: "hackathon",
      name: flags.name.trim(),
      description: (flags.description || "").trim(),
      organizer: (flags.organizer || "TBD").trim(),
      websiteUrl: flags.url ? getSafeUrl(flags.url) : "",
      mode,
      location: flags.location ? flags.location.trim() : undefined,
      registrationOpensAt: flags["reg-open"]
        ? assertDateOnly(flags["reg-open"], "--reg-open")
        : undefined,
      registrationDeadline: regDeadline,
      pptDeadline,
      registrationFee: (flags.fee || "TBD").trim(),
      eventStartAt: start,
      eventEndAt: end,
      eligibility: (flags.eligibility || "TBD").trim(),
      teamSize: (flags["team-size"] || "TBD").trim(),
      prizeInfo: (flags.prize || "TBD").trim(),
      notes: (flags.notes || "").trim(),
      lifecycleStatus,
      applicationStatus,
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    });
    await setDoc(doc(db, "teams", TEAM_ID, "hackathons", id), hackathon);

    // Auto-create calendar/reminder milestones for registration & PPT deadlines
    const autoMilestones = [];
    if (regDeadline) {
      autoMilestones.push({
        id: `ms-reg-${Date.now()}`,
        title: "Registration Deadline",
        description: `Registration fee: ${hackathon.registrationFee}`,
        dateOnly: regDeadline,
      });
    }
    if (pptDeadline) {
      autoMilestones.push({
        id: `ms-ppt-${Date.now() + 1}`,
        title: "PPT / Pitch Deck Submission",
        description: `Submit PPT/abstract for ${hackathon.name}`,
        dateOnly: pptDeadline,
      });
    }
    for (const ms of autoMilestones) {
      await setDoc(
        doc(db, "teams", TEAM_ID, "hackathons", id, "milestones", ms.id),
        {
          id: ms.id,
          hackathonId: id,
          title: ms.title,
          description: ms.description,
          isAllDay: true,
          dateOnly: ms.dateOnly,
          status: "pending",
          reminderOffsets: [7, 3, 1, 0],
          createdBy: uid,
          createdAt: now,
          updatedAt: now,
        }
      );
    }

    const notified = await sendNtfyAlert({
      title: `New Hackathon: ${hackathon.name}`,
      body: [
        `Mode: ${hackathon.mode}${hackathon.location ? ` (${hackathon.location})` : ""}`,
        `Event: ${start}${end !== start ? ` to ${end}` : ""}`,
        regDeadline ? `Reg Deadline: ${regDeadline}` : null,
        pptDeadline ? `PPT Deadline: ${pptDeadline}` : null,
        `Fee: ${hackathon.registrationFee}`,
        `Prize: ${hackathon.prizeInfo}`,
        hackathon.websiteUrl ? `Site: ${hackathon.websiteUrl}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      tags: "trophy,calendar",
      priority: "default",
      clickUrl: `https://calyx-alpha-taupe.vercel.app/hackathons/${id}`,
    });

    console.log(
      `OK hackathon added: ${id} — ${hackathon.name} (${start} to ${end}) | Fee: ${hackathon.registrationFee} | Auto-milestones: ${autoMilestones.length} | ntfy: ${notified ? "sent" : "skipped"}`
    );
    process.exit(0);
  }

  if (group === "hackathon" && action === "list") {
    const snap = await getDocs(collection(db, "teams", TEAM_ID, "hackathons"));
    const items = snap.docs
      .map((d) => ({ ...d.data(), id: d.id }))
      .filter(
        (d) =>
          d.kind !== "team" &&
          d.kind !== "meeting" &&
          d.kind !== "research" &&
          d.kind !== "config"
      )
      .sort((a, b) => String(a.eventStartAt || "").localeCompare(String(b.eventStartAt || "")));
    if (items.length === 0) {
      console.log("No hackathons yet.");
    } else {
      for (const h of items) {
        console.log(
          `[${h.eventStartAt || "TBD"}] ${h.name} | ${h.lifecycleStatus} / ${h.applicationStatus} (${h.id})`
        );
      }
    }
    process.exit(0);
  }

  if (group === "milestone" && action === "add") {
    if (!flags.hackathon || !flags.title || !flags.date) {
      throw new Error("milestone add requires --hackathon <id>, --title, and --date YYYY-MM-DD");
    }
    const dateOnly = assertDateOnly(flags.date, "--date");
    const isTimed = Boolean(flags.time);
    let dueAt;
    if (isTimed) {
      if (!/^\d{2}:\d{2}$/.test(flags.time)) {
        throw new Error(`--time must be HH:MM 24h IST (got "${flags.time}")`);
      }
      dueAt = new Date(`${dateOnly}T${flags.time}:00+05:30`).toISOString();
    }
    const id = `ms-${Date.now()}`;
    const milestone = stripUndefined({
      id,
      hackathonId: flags.hackathon,
      title: flags.title.trim(),
      description: (flags.description || "").trim(),
      isAllDay: !isTimed,
      dateOnly: isTimed ? undefined : dateOnly,
      dueAt,
      status: "pending",
      reminderOffsets: [7, 3, 1, 0],
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    });
    await setDoc(
      doc(db, "teams", TEAM_ID, "hackathons", flags.hackathon, "milestones", id),
      milestone
    );
    console.log(`OK milestone added: ${id} (${dateOnly}${isTimed ? ` ${flags.time} IST` : ""}) — ${milestone.title}`);
    process.exit(0);
  }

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
      sourceUrl: flags.link ? getSafeUrl(flags.link) : undefined,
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
      meetLink: flags.link ? getSafeUrl(flags.link) : undefined,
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
