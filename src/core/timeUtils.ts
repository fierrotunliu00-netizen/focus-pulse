import { DailyStats } from './types';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/**
 * Formats a Date into a local YYYY-MM-DD key.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Shifts a YYYY-MM-DD local date key by a number of calendar days.
 */
export function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const shifted = new Date(year, month - 1, day + deltaDays);
  return getLocalDateKey(shifted);
}

/**
 * Returns an ordered list of YYYY-MM-DD keys ending at `endDate` (oldest first).
 */
export function getLastNDaysKeys(endDate: Date, count: number): string[] {
  const safeCount = Math.max(0, Math.floor(count));
  const endKey = getLocalDateKey(endDate);
  const keys: string[] = [];
  for (let offset = safeCount - 1; offset >= 0; offset -= 1) {
    keys.push(shiftLocalDateKey(endKey, -offset));
  }
  return keys;
}

/**
 * Returns a short 3-letter weekday label (e.g. "Mon") for a YYYY-MM-DD key.
 */
export function getShortDayLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return WEEKDAY_LABELS[date.getDay()];
}

/**
 * Formats a duration in seconds into a human-readable compact string.
 */
export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  if (safeSeconds < 60) {
    return `${safeSeconds}s`;
  }
  const totalMinutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  if (totalMinutes < 60) {
    return seconds > 0 && totalMinutes < 10
      ? `${totalMinutes}m ${seconds}s`
      : `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}

/**
 * Formats seconds as a digital countdown clock (MM:SS).
 */
export function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Calculates the active coding streak (in consecutive days) ending today or yesterday.
 * Starting from yesterday when today has not yet reached the threshold prevents
 * resetting an ongoing streak at the start of a new day.
 */
export function calculateStreak(
  days: Record<string, DailyStats>,
  todayKey: string,
  minSecondsPerDay = 60
): number {
  const threshold = Math.max(1, minSecondsPerDay);
  const todayStats = days[todayKey];
  let cursor =
    todayStats && todayStats.totalSeconds >= threshold
      ? todayKey
      : shiftLocalDateKey(todayKey, -1);

  let streak = 0;
  while (true) {
    const entry = days[cursor];
    if (!entry || entry.totalSeconds < threshold) {
      break;
    }
    streak += 1;
    cursor = shiftLocalDateKey(cursor, -1);
  }
  return streak;
}
