<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Strict Calyx Data Policy
- **NEVER** add mock, fake, sample, or hardcoded demo data (no fake members, hackathons, milestones, tasks, activities, notifications, or invite codes).
- Always initialize empty states cleanly until real user-created or persisted Firestore data exists.
- Read `CALYX_CONTEXT.md` before making architectural or feature changes.

## Agent Workflow: Add a Hackathon from a Name or URL
When **Kevin, Leela, or Shiloh** asks you to *"add \<hackathon name or URL\> to Calyx"*:
1. Search the web for the official hackathon website (and Devfolio/ETHGlobal/Unstop/Hack2skill page if applicable).
2. Run `npm run calyx -- hackathon inspect <url>` (and/or browse/read the official site) to extract **real, verified details** — never invent dates, prizes, or links (use `"TBD"` or omit unknown optional flags).
3. Add the hackathon to live Firestore:
   ```bash
   npm run calyx -- hackathon add \
     --name "<Official Name>" \
     --organizer "<Organizer>" \
     --url "<https://official-site>" \
     --mode "online|offline|hybrid" \
     --location "<City/Venue if offline/hybrid>" \
     --reg-open "YYYY-MM-DD" \
     --reg-deadline "YYYY-MM-DD" \
     --ppt-deadline "YYYY-MM-DD" \
     --fee "<Free or exact fee amount>" \
     --start "YYYY-MM-DD" \
     --end "YYYY-MM-DD" \
     --eligibility "<Eligibility>" \
     --team-size "<Team size>" \
     --prize "<Prize pool>" \
     --description "<Concise summary>" \
     --notes "<Key tracks/requirements>"
   ```
4. For every verified round/deadline on the official site (registration close, abstract/idea submission, prototype, final demo), add it using the returned `<hackathonId>`:
   ```bash
   npm run calyx -- milestone add --hackathon "<hackathonId>" --title "<Round Title>" --date "YYYY-MM-DD" [--time "HH:MM"] [--description "<Deliverable>"]
   ```
5. Report back the exact Hackathon ID, URL, dates (IST), and milestones added so they appear instantly at https://calyx-alpha-taupe.vercel.app.
