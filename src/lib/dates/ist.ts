export const APP_TIMEZONE = "Asia/Kolkata";

/**
 * Returns today's YYYY-MM-DD string in Asia/Kolkata without UTC day-shift bugs.
 */
export function getTodayISTDateOnly(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD date-only string cleanly without timezone shifting.
 */
export function formatDateOnly(dateOnly?: string): string {
  if (!dateOnly) return "TBD";
  const [y, m, d] = dateOnly.split("-").map(Number);
  if (!y || !m || !d) return dateOnly;
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(utcDate);
}

/**
 * Formats an ISO UTC timestamp in Asia/Kolkata (IST).
 */
export function formatISTDateTime(isoString?: string): string {
  if (!isoString) return "TBD";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TIMEZONE,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatRelativeTime(
  isoString: string,
  nowMs?: number | null
): string {
  if (!nowMs) return formatISTDateTime(isoString);
  const date = new Date(isoString);
  const diffMs = nowMs - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatISTDateTime(isoString);
}

/**
 * Computes integer day difference between target (dateOnly or dueAt) and today in IST.
 */
export function getDaysRemainingIST(opts: {
  isAllDay?: boolean;
  dateOnly?: string;
  dueAt?: string;
  nowMs?: number | null;
}): number | null {
  if (!opts.nowMs) return null;
  const todayStr = getTodayISTDateOnly(new Date(opts.nowMs));
  let targetDateStr = opts.dateOnly;

  if (!targetDateStr && opts.dueAt) {
    targetDateStr = getTodayISTDateOnly(new Date(opts.dueAt));
  }
  if (!targetDateStr) return null;

  const [ty, tm, td] = todayStr.split("-").map(Number);
  const [dy, dm, dd] = targetDateStr.split("-").map(Number);
  const todayUTC = Date.UTC(ty, tm - 1, td);
  const targetUTC = Date.UTC(dy, dm - 1, dd);
  return Math.round((targetUTC - todayUTC) / (1000 * 60 * 60 * 24));
}

export function formatCountdownLabel(days: number | null): string {
  if (days === null) return "No date";
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Tomorrow";
  return `In ${days}d`;
}
