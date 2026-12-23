import { MONTHS } from "./options";

export const TIME_ZONE = "America/New_York";

/** e.g. "September 22, 2026 at 3:04 PM EDT" */
export function formatTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

/** "2026-09-22" → "September 22, 2026" (no time-zone shifting). */
export function formatISODate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const month = MONTHS.find((x) => x.value === m[2])?.label ?? m[2];
  return `${month} ${Number(m[3])}, ${m[1]}`;
}

/** YYYY-MM-DD for a date in New York time (used in folder and file names). */
export function isoDateInNewYork(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

