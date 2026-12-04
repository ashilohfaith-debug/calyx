# CALYX — Project Context & Architecture Specification

> **Status:** Context Initialization (V1 Specification)  
> **Primary Audience:** Developers, Architects, and AI Coding Agents  
> **Rule:** Read this document completely before making architectural, schema, security, or scope decisions.

---

## 1. Product Identity & Vision

- **Product Name:** Calyx
- **Category:** Private Hackathon Team Management Platform
- **Tagline:** *Discover. Organize. Build. Compete.*
- **Supporting Message:** *Stay organized. Never miss an opportunity.*

### What Calyx Is
Calyx is a private, real-time, collaborative command center built for a small team of friends and builders (initially **1 private team of ~4–5 members**) to organize hackathons, manage applications and registrations, track custom deadlines, coordinate tasks, and stay aligned throughout competitions.

### What Calyx Is Not (V1)
Calyx is **not** a public hackathon discovery portal, social network, or multi-tenant SaaS marketplace. V1 focuses exclusively on solving one private team's operational and deadline-tracking needs reliably.

### Core Product Philosophy
- **Polished SaaS feel:** Clarity, hierarchy, and speed inspired by Linear, Notion, Vercel, and Raycast—never a generic student CRUD app.
- **Zero-friction, high-trust:** Instant onboarding without sacrificing workspace security.
- **Deadline reliability:** Missed deadlines are unacceptable; reminders and timezone handling must be deterministic and resilient.
- **Purposeful simplicity:** Every feature and dependency must earn its place. No over-engineering.
- **Mobile-friendly & real-time:** Usable on desktop, laptop, tablet, and mobile with live Firestore synchronization.

---

## 2. Functional Requirements (V1)

### 2.1 Member Onboarding & Authentication
- **User Experience:**
  1. A team member opens the private Calyx workspace.
  2. They enter their display name and private team invite code.
  3. Behind the scenes, the app authenticates via **Firebase Anonymous Authentication** (assigning a persistent Firebase `uid`) and calls a trusted backend endpoint to validate the invite code and register team membership.
  4. Once validated, the member immediately lands on the team dashboard.
- **No Email/Password/Phone in V1 UI:** Keep onboarding frictionless.
- **Security Requirement:** Name-only onboarding alone cannot protect a private workspace.
  - Invitation validation **must** occur on a trusted backend (Cloud Function) against server-stored invite records.
  - **Never** hardcode invite codes or secrets in frontend JavaScript or `NEXT_PUBLIC_*` environment variables.
- **Known Limitations of Anonymous Auth (Documented for Team & Future Work):**
  - Sessions are tied to the specific browser/device storage. Clearing browser data or switching devices creates a new anonymous `uid`.
  - Cross-device account recovery is not available in V1.
  - **Future Path:** Firebase `linkWithCredential` (e.g., Google or GitHub OAuth) can be added later without changing the core `uid`-based data model.

### 2.2 Hackathon Management
Members can create, view, edit, and manage hackathons. Each hackathon record supports:
- Name, description, organizer, official website URL
- Registration opening date, registration deadline
- Event start date, event end date
- Participation mode (`online` | `offline` | `hybrid`) and location (when applicable)
- Eligibility requirements, team size requirements, prize information, relevant notes
- **Two strictly separate status fields** (never merged):

| Field | Allowed Values |
| :--- | :--- |
| **`lifecycleStatus`** | `Interested`, `Evaluating`, `Applied`, `Registered`, `In Progress`, `Completed`, `Withdrawn` |
| **`applicationStatus`** | `Not Started`, `Preparing Application`, `Submitted`, `Under Review`, `Shortlisted`, `Rejected`, `Accepted` |

### 2.3 Custom Milestones & Deadlines
Each hackathon supports **unlimited customizable milestones** (never hardcode a fixed number of rounds).
- **Examples:** Registration opens/closes, idea submission, abstract submission, Round 1/2 submission, prototype submission, final presentation, event begins/ends.
- **Milestone Fields:**
  - `title`, `description`
  - Date/time representation (see §2.4 for date-only vs. timestamp rules)
  - `status` (`pending` | `completed` | `cancelled`)
  - Optional `assignedMemberId`
  - Optional reminder configuration (overrides or toggles)
  - `hackathonId` (parent reference)
  - `createdBy`, `createdAt`, `updatedAt`
- **Actions:** Create, edit, complete, reopen, and cancel milestones.

### 2.4 Shared Team Calendar & Timezone Handling
- **Views:** Month, Week, Agenda, and Timeline (via FullCalendar).
- **Single Source of Truth:** Reads directly from milestone records—never duplicate milestone data into a separate calendar collection.
- **Capabilities:**
  - Visually distinguish upcoming, overdue, and completed deadlines.
  - Display milestone titles and deadline countdowns.
  - Support date navigation and clicking any event to open the milestone and its parent hackathon.
  - Live updates when milestones change.
- **Timezone Rule (`Asia/Kolkata`):**
  - Display timezone across the application is **`Asia/Kolkata` (IST, UTC+5:30)**.
  - **Date-only deadlines vs. exact timestamps must be stored separately:**
    - `isAllDay: true` + `dateOnly: "YYYY-MM-DD"` for date-only deadlines (rendered without UTC-to-IST day shifting).
    - `isAllDay: false` + `dueAt: Timestamp` (UTC instant) for exact time deadlines, formatted in `Asia/Kolkata`.

### 2.5 Automatic Deadline Reminders
- **Default Reminder Schedule:** `7 days before`, `3 days before`, `1 day before`, and `on the deadline day` (designed to be configurable per milestone/team in future versions).
- **Reliability Rules:**
  - Never depend on a client browser being open.
  - Prevent duplicate reminders across retries or concurrent runs using deterministic idempotency keys.
  - Automatically stop reminders when a milestone is `completed` or `cancelled`.
  - Recalculate/handle deadline date changes cleanly (keyed by target date/window so updated deadlines still notify appropriately).
  - Maintain an audit trail in `reminderLogs`.
- **Notification Delivery Priority (V1):**
  1. **In-app notifications** (persisted in Firestore).
  2. **Browser push notifications** via Firebase Cloud Messaging (FCM), **only** where the user has granted permission, the service worker is registered, and FCM/VAPID configuration is verified.
  - Email notifications are deferred to future scope.

### 2.6 Task Management & Collaboration
Team members can create, assign, and track tasks:
- **Fields:** `title`, `description`, `hackathonId` (optional or linked), `assignedTo` (member `uid`), `dueDate` (date-only or timestamp), `status` (`To Do` | `In Progress` | `Completed`), `priority` (`Low` | `Medium` | `High` | `Urgent`), `createdBy`, `createdAt`, `updatedAt`.
- **Views:** Kanban board (primary) + filtered views to immediately answer:
  - Who is working on what?
  - What is overdue?
  - What needs immediate attention?
  - What is completed?

### 2.7 Team Activity Feed
- Tracks meaningful workspace events: hackathon added, deadline updated, milestone completed, task assigned, task completed, member joined.
- **Trust Boundary:** Activity documents **must** be generated by trusted backend operations (Cloud Functions / Firestore triggers or callable functions). Clients are strictly forbidden from writing directly to `activities`.

### 2.8 In-App Notification Center
- Displays deadline reminders, task assignments, task updates, hackathon updates, milestone changes, and key team activity.
- Supports `read` / `unread` state, timestamps, mark-all-read, and deep-linking directly to the associated hackathon, milestone, or task.

---

## 3. Technology Stack

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS | Strict TypeScript (`noImplicitAny`, avoid `any`). |
| **Auth** | Firebase Authentication (Anonymous Auth) | Backed by server-validated team invite flow. |
| **Database** | Cloud Firestore | Real-time listeners, offline persistence optional, composite indexes. |
| **Backend Automation** | Firebase Cloud Functions (2nd Gen), Cloud Scheduler | Scheduled reminder engine, invite validation, trusted activity/notification writes. |
| **Push Messaging** | Firebase Cloud Messaging (FCM) | Progressive enhancement; requires service worker + permission. |
| **Hosting & CI/CD** | Vercel (frontend), GitHub + GitHub Actions (CI & Firebase deploy) | Vercel handles preview/prod frontend; GitHub Actions runs lint, typecheck, tests, rules tests, and Firebase deploys. |
| **Local Testing** | Firebase Emulator Suite | Auth, Firestore, Functions, and Security Rules unit tests. |
| **UI & Motion** | Lucide React, FullCalendar, Motion, Magic UI, React Bits, Motion Primitives | Add selectively; audit bundle size, licensing, and maintenance before installing. |

---

## 4. Firestore Database Architecture

### 4.1 Collection Structure
The schema is scoped under `teams/{teamId}` so V1 supports one private team cleanly while remaining ready for multiple private teams later without a structural rewrite:

```text
teams/
  {teamId}/
    (team metadata: name, slug, createdAt, timezone: "Asia/Kolkata")
    members/
      {userId}/
        (displayName, role, joinedAt, fcmTokens[], isActive)
        notifications/
          {notificationId}/
            (type, title, body, entityType, entityId, hackathonId, isRead, readAt, createdAt)
    hackathons/
      {hackathonId}/
        (name, description, organizer, websiteUrl, mode, location,
         registrationOpensAt, registrationDeadline, eventStartAt, eventEndAt,
         eligibility, teamSize, prizeInfo, notes,
         lifecycleStatus, applicationStatus, createdBy, createdAt, updatedAt)
        milestones/
          {milestoneId}/
            (hackathonId, teamId, title, description, isAllDay, dateOnly, dueAt,
             status, assignedMemberId, reminderOffsets, createdBy, createdAt, updatedAt)
    tasks/
      {taskId}/
        (teamId, hackathonId, title, description, assignedTo, dueDateOnly, dueAt,
         status, priority, createdBy, createdAt, updatedAt)
    activities/
      {activityId}/
        (teamId, actorId, actorName, actionType, entityType, entityId, summary, createdAt)

invites/
  {inviteId}/
    (teamId, codeHash, maxUses, usedCount, expiresAt, isActive, createdAt)

reminderLogs/
  {reminderLogId}/
    (teamId, hackathonId, milestoneId, windowKey, targetDateKey, sentAt, status)
```

### 4.2 Key Design Decisions
1. **Per-member `notifications` subcollection (`members/{userId}/notifications/{notificationId}`):**
   - Preferred over a single team-level `notifications` collection because each member has independent `isRead` / `readAt` state, avoiding document write contention and unbounded `readBy` arrays.
2. **Milestones under `hackathons/{hackathonId}/milestones/{milestoneId}`:**
   - Preserves clear parent ownership while enabling team-wide calendar and reminder queries via Firestore `collectionGroup('milestones')` filtered by `teamId` (backed by composite indexes).
3. **Server Timestamps & Stable IDs:**
   - Use `serverTimestamp()` for `createdAt` and `updatedAt`.
   - Use deterministic IDs for `reminderLogs` (e.g., `${milestoneId}_${windowKey}_${targetDateKey}`) so scheduled retries are idempotent.
4. **Minimal Duplication:**
   - Calendar and countdowns query `milestones` directly.
   - `invites` and `reminderLogs` live at root and are inaccessible to clients.

---

## 5. Security Architecture

### 5.1 Core Principles
- **Zero trust in client payloads:** Never trust client-supplied `userId`, `teamId`, or role claims without verifying `request.auth.uid` and membership in Firestore Security Rules / Cloud Functions.
- **Private Invite Redemption:**
  - Client submits `{ displayName, inviteCode }` to an HTTPS Callable Cloud Function (`joinTeamWithInvite`).
  - Function verifies `context.auth.uid`, hashes/compares `inviteCode` against `invites/{inviteId}` inside a Firestore transaction, checks expiration/usage limits, creates `teams/{teamId}/members/{uid}`, and emits a trusted `member_joined` activity.
- **Firestore Security Rules Strategy:**
  - Default deny (`allow read, write: if false;`).
  - Helper functions: `isSignedIn()`, `isTeamMember(teamId)`, `isOwner(userId)`.
  - `invites` and `reminderLogs`: `allow read, write: if false;` (Admin SDK only).
  - `activities`: `allow read: if isTeamMember(teamId); allow write: if false;` (Cloud Functions only).
  - `members/{userId}/notifications`: `allow read, update: if isTeamMember(teamId) && isOwner(userId)` (only allowing `isRead`/`readAt` updates; `create, delete: if false`).
  - `hackathons`, `milestones`, `tasks`: `allow read, write: if isTeamMember(teamId)` with field validation (types, allowed enum values, `teamId` immutability).
- **Security Rules Testing:**
  - All rules must be tested locally and in CI using the Firebase Emulator Suite and `@firebase/rules-unit-testing`.
- **Firebase App Check:**
  - Enable App Check (reCAPTCHA Enterprise / v3 for web) to protect callable Cloud Functions and Firestore from unauthorized automated traffic.
- **Secrets & Environment Variables:**
  - Never expose Firebase Admin service account keys, invite hashes, or private API keys to the browser.
  - Store backend secrets in Firebase Secret Manager / GitHub Actions Secrets, and frontend public config in Vercel environment variables (`NEXT_PUBLIC_FIREBASE_*`).

---

## 6. Backend Automation & Cost Model

### 6.1 Scheduled Reminder Engine
1. **Cloud Scheduler** triggers a **2nd Gen Cloud Function** on a regular cadence (e.g., every 30 or 60 minutes).
2. The function queries active milestones (`status == "pending"`) across `collectionGroup('milestones')`.
3. For each milestone, it computes the current date/time in `Asia/Kolkata` and evaluates active reminder windows (`7d`, `3d`, `1d`, `0d`).
4. For each due window, it constructs the deterministic key `${milestoneId}_${windowKey}_${targetDateKey}` and checks/creates `reminderLogs/{key}` inside a Firestore transaction.
5. If not yet sent, it writes per-member `notifications` documents (assigned member or all active team members) and dispatches FCM push messages to registered `fcmTokens`, pruning invalid/expired tokens.
6. Retries or overlapping runs safely no-op due to the transactional `reminderLogs` check.

### 6.2 Firebase Billing & Cost Awareness
- **Important:** Deploying 2nd Gen Cloud Functions and Cloud Scheduler typically requires the **Firebase Blaze (pay-as-you-go)** plan, even though the frontend is hosted on Vercel's free/hobby tier.
- **Cost-Conscious Practices:**
  - Keep scheduled frequency reasonable (hourly or 30-min, not every minute).
  - Use indexed queries on `status == "pending"` so completed/cancelled milestones are skipped.
  - Configure Artifact Registry image cleanup policies so old Cloud Function container images do not accumulate storage fees.
  - Avoid unnecessary Firestore listener fan-out on large historical collections.

---

## 7. UI/UX Direction & Page Architecture

### 7.1 Visual Identity
- **Dark-first aesthetic:** Deep charcoal/near-black surfaces (`#09090B` / `#0F0F12`), subtle `1px` borders, crisp typography, strong hierarchy.
- **Accents:** Refined violet/purple primary accent with subtle cyan highlights for status/deadlines.
- **Avoid:** Generic templates, excessive gradients, heavy glassmorphism, gratuitous neon glows, oversized cards, or distracting animations.
- **Motion:** Purposeful micro-interactions (page transitions, modals, number tickers, subtle loading/empty states). Respect `prefers-reduced-motion` and lazy-load heavy components (like FullCalendar).

### 7.2 Application Pages (V1)
1. **Onboarding (`/onboarding`):** Name + private invite code entry, clean error/loading states.
2. **Dashboard (`/dashboard`):** Action-first overview—next upcoming deadline, approaching milestones, active hackathons, pending/overdue tasks, ownership summary.
3. **Hackathons (`/hackathons`):** Filterable list/grid with lifecycle & application status badges.
4. **Hackathon Detail (`/hackathons/[id]`):** Full metadata, separate lifecycle/application controls, custom milestones list, linked tasks.
5. **Shared Calendar (`/calendar`):** FullCalendar (Month/Week/Agenda/Timeline) in `Asia/Kolkata`, countdowns, click-through to milestone/hackathon.
6. **Tasks (`/tasks`):** Kanban board (`To Do`, `In Progress`, `Completed`) + priority/assignee/overdue filters.
7. **Notifications (`/notifications`):** Unread/read filter, mark-all-read, deep links to target entities.
8. **Team Activity (`/activity`):** Chronological audit feed of trusted team events.
9. **Team Members (`/team`):** Active members list, roles, invite management (authorized/admin).
10. **Settings (`/settings`):** Notification/FCM push opt-in, display preferences, session info & anonymous auth notice.

### 7.3 Responsive Design
- Intentionally designed for **desktop, laptop, tablet, and mobile**—not a compressed desktop layout.
- Collapsible navigation/bottom bar on mobile, mobile-friendly agenda default on calendar, single-column/swipeable Kanban lanes, accessible touch targets.

---

## 8. Repository Structure, CI/CD & Environment Separation

### 8.1 Target Repository Structure
```text
calyx/
├── .github/workflows/
│   ├── ci.yml                  # Lint, typecheck, unit/integration tests, Next.js build
│   ├── firebase-tests.yml      # Emulator Suite & Firestore Security Rules tests
│   └── firebase-deploy.yml     # Protected deploy of rules, indexes, and Cloud Functions
├── public/
│   ├── logo/
│   └── assets/
├── src/
│   ├── app/                    # Next.js App Router pages
│   ├── components/             # UI, animations, dashboard, calendar, hackathons, tasks
│   ├── lib/                    # firebase/, auth/, notifications/, dates/ (Asia/Kolkata helpers)
│   ├── hooks/
│   ├── types/
│   └── utils/
├── functions/
│   └── src/                    # reminders/, notifications/, activity/, invites/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── security-rules/
├── firestore.rules
├── firestore.indexes.json
├── firebase.json
├── .firebaserc
├── .env.example
├── package.json
├── CALYX_CONTEXT.md
└── README.md
```

### 8.2 CI/CD & Environments
- **GitHub Actions:** Quality gates (install, ESLint, `tsc --noEmit`, unit/integration tests, Firestore rules tests, production build) and protected Firebase deployments.
- **Vercel:** Standard Git integration for frontend preview and production deployments (do not duplicate in GitHub Actions).
- **Environment Separation:** Use separate Firebase projects for `development`/`staging` and `production` (`.firebaserc` aliases). Include `.env.example` with placeholder keys only; never commit real secrets.

---

## 9. Project Scope Control

### V1 Scope (In)
- Private team onboarding (name + backend-validated invite code + Anonymous Auth)
- Team member management
- Hackathon CRUD with separate lifecycle & application statuses
- Unlimited custom milestones per hackathon
- Shared calendar (`Asia/Kolkata`, date-only vs. timestamp safe) & deadline countdowns
- Automated backend deadline reminders (in-app + progressive FCM push)
- Task management (Kanban, assignments, priorities, overdue visibility)
- Trusted team activity feed
- In-app notification center
- Responsive, dark-first SaaS UI

### Explicitly Out of Scope for V1
- Public hackathon discovery, public profiles, social feeds, matching, community forums
- PDF/document vault or complex file management
- Payments, subscriptions, enterprise RBAC
- Microservices, Kubernetes, Redis, Kafka, unnecessary external APIs

---

## 10. Permanent AI Coding Agent Rules & Workflow

### Non-Negotiable Rules
1. Read `CALYX_CONTEXT.md` before making architectural or feature changes.
2. Treat this document as the primary product and architecture reference.
3. Do not silently alter V1 scope or add out-of-scope features.
4. Do not introduce new technologies or packages without explaining why they are needed.
5. Do not create fake backend integrations or present mock data as persisted data.
6. Do not claim Firebase features (Auth, Rules, Functions, FCM) work until configured and tested.
7. Never hardcode credentials, invite codes, or service account keys.
8. Never weaken Firestore Security Rules to bypass development friction.
9. Write strict TypeScript (avoid unnecessary `any`) and keep components reusable.
10. Always handle loading, empty, success, and error states.
11. Maintain accessibility (keyboard nav, ARIA, contrast) and `prefers-reduced-motion`.
12. Test critical logic and security rules before claiming completion.
13. Update documentation whenever architecture or behavior changes.
14. Never sacrifice deadline reliability or data security for visual polish.

### Standard Feature Workflow
1. Read `CALYX_CONTEXT.md` and inspect the relevant codebase.
2. Identify affected components, Firestore collections, security rules, and indexes.
3. Formulate a concise implementation plan.
4. Implement incrementally with clean, typed code.
5. Test functionality (unit/integration + Emulator/Security Rules where applicable).
6. Verify responsive behavior (desktop + mobile) and accessibility.
7. Update documentation if architecture or behavior changed.
