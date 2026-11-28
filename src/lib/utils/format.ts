/**
 * Utility helpers for timezone-aware timestamps and freshness evaluation.
 * Freshness thresholds represent application policy and are disclosed in UI.
 */

export const STATION_STALE_HOURS = 3;
export const FORECAST_STALE_HOURS = 6;

export function parseTimestampMs(isoOrDate?: string | null): number | null {
  if (!isoOrDate) return null;
  const parsed = Date.parse(isoOrDate);
  return Number.isNaN(parsed) ? null : parsed;
}

export function hoursSince(isoOrDate?: string | null, nowMs = Date.now()): number | null {
  const ms = parseTimestampMs(isoOrDate);
  if (ms === null) return null;
  return (nowMs - ms) / (1000 * 60 * 60);
}

export function isTimestampStale(
  isoOrDate: string | null | undefined,
  maxAgeHours: number,
  nowMs = Date.now()
): boolean {
  const age = hoursSince(isoOrDate, nowMs);
  if (age === null) return true;
  return age > maxAgeHours;
}

/**
 * Formats an ISO or Open-Meteo local timestamp (e.g. "2026-11-26T17:30") safely
 * with the location's IANA timezone without silently shifting into UTC errors.
 */
export function formatLocalDateTime(
  value: string | undefined,
  timezone = "Asia/Kolkata",
  locale = "en-IN"
): string {
  if (!value) return "Time unavailable";

  // Open-Meteo hourly/current times omit offset when timezone=auto, e.g. "2026-11-26T17:30"
  const hasOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
  if (!hasOffset && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
    const [datePart, timePart] = value.split("T");
    if (datePart && timePart) {
      const [y, m, d] = datePart.split("-").map(Number);
      const [hh, mm] = timePart.split(":").map(Number);
      if (
        y !== undefined &&
        m !== undefined &&
        d !== undefined &&
        hh !== undefined &&
        mm !== undefined
      ) {
        const months = [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ];
        const hhStr = String(hh).padStart(2, "0");
        const mmStr = String(mm).padStart(2, "0");
        return `${d} ${months[(m - 1) % 12] ?? ""} ${y}, ${hhStr}:${mmStr}`;
      }
    }
  }

  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone,
    }).format(new Date(parsed));
  } catch {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(parsed));
  }
}

export function formatHourLabel(isoOrLocal: string): string {
  const match = isoOrLocal.match(/T(\d{2}:\d{2})/);
  if (match?.[1]) return match[1];
  const parsed = Date.parse(isoOrLocal);
  if (Number.isNaN(parsed)) return isoOrLocal;
  return new Date(parsed).toISOString().slice(11, 16);
}

export function formatAgeLabel(isoOrDate?: string | null, nowMs = Date.now()): string {
  const ageHours = hoursSince(isoOrDate, nowMs);
  if (ageHours === null) return "Age unknown";
  if (ageHours < 0) return "Upcoming forecast";
  const mins = Math.round(ageHours * 60);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(ageHours * 10) / 10;
  return `${hrs}h ago`;
}

/**
 * Formats a timestamp or Date as YYYY-MM-DD in the given IANA timezone
 * so daily "logged today" checks respect household local midnight (e.g. IST).
 */
export function formatDateKeyInTimeZone(
  value: string | Date,
  timezone = "Asia/Kolkata"
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";

  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
}

export function isSameLocalDay(
  isoTimestamp: string,
  timezone = "Asia/Kolkata",
  referenceNow: Date = new Date()
): boolean {
  const targetDay = formatDateKeyInTimeZone(isoTimestamp, timezone);
  const currentDay = formatDateKeyInTimeZone(referenceNow, timezone);
  return Boolean(targetDay && currentDay && targetDay === currentDay);
}
