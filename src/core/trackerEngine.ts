import {
  calculateStreak,
  getLastNDaysKeys,
  getLocalDateKey,
  getShortDayLabel,
  shiftLocalDateKey,
} from './timeUtils';
import {
  ActivityContext,
  DailyStats,
  DashboardSnapshot,
  DaySummary,
  FocusSnapshot,
  RankedEntry,
  StatsStoreData,
} from './types';

const MAX_TICK_DELTA_SECONDS = 5;
const DEFAULT_RETAIN_DAYS = 90;

/**
 * Creates an empty DailyStats object for a given YYYY-MM-DD key.
 */
export function createEmptyDailyStats(date: string): DailyStats {
  return {
    date,
    totalSeconds: 0,
    focusSessionsCompleted: 0,
    projects: {},
    languages: {},
  };
}

/**
 * Core time-tracking engine decoupled from VS Code APIs for deterministic testing.
 */
export class TrackerEngine {
  private store: StatsStoreData;
  private idleTimeoutMs: number;
  private windowFocused = true;
  private lastActivityMs = 0;
  private lastTickMs = 0;
  private context: ActivityContext = {
    project: 'No Workspace',
    language: 'plaintext',
  };

  constructor(initialStore?: StatsStoreData, idleTimeoutSeconds = 120, nowMs = Date.now()) {
    this.store = initialStore
      ? {
          version: 1,
          days: { ...initialStore.days },
        }
      : { version: 1, days: {} };
    this.idleTimeoutMs = Math.max(15, idleTimeoutSeconds) * 1000;
    this.lastActivityMs = nowMs;
    this.lastTickMs = nowMs;
  }

  public setIdleTimeoutSeconds(seconds: number): void {
    this.idleTimeoutMs = Math.max(15, seconds) * 1000;
  }

  public setWindowFocused(focused: boolean, nowMs = Date.now()): void {
    this.windowFocused = focused;
    this.lastTickMs = nowMs;
    if (focused) {
      this.lastActivityMs = nowMs;
    }
  }

  public recordActivity(nowMs = Date.now(), nextContext?: Partial<ActivityContext>): void {
    this.lastActivityMs = nowMs;
    if (nextContext?.project) {
      this.context.project = nextContext.project;
    }
    if (nextContext?.language) {
      this.context.language = nextContext.language;
    }
  }

  public setContext(nextContext: Partial<ActivityContext>): void {
    if (nextContext.project) {
      this.context.project = nextContext.project;
    }
    if (nextContext.language) {
      this.context.language = nextContext.language;
    }
  }

  public isActive(nowMs = Date.now()): boolean {
    return this.windowFocused && nowMs - this.lastActivityMs <= this.idleTimeoutMs;
  }

  /**
   * Advances tracked coding time based on elapsed seconds since the previous tick.
   * Caps each tick delta to protect against OS sleep/suspend jumps.
   */
  public tick(nowMs = Date.now(), nowDate: Date = new Date(nowMs)): number {
    const rawDeltaSeconds = Math.floor((nowMs - this.lastTickMs) / 1000);
    if (rawDeltaSeconds <= 0) {
      return 0;
    }

    this.lastTickMs += rawDeltaSeconds * 1000;
    if (!this.isActive(nowMs)) {
      return 0;
    }

    const creditedSeconds = Math.min(rawDeltaSeconds, MAX_TICK_DELTA_SECONDS);
    const todayKey = getLocalDateKey(nowDate);
    const dayStats = this.getOrCreateDay(todayKey);

    dayStats.totalSeconds += creditedSeconds;
    dayStats.projects[this.context.project] =
      (dayStats.projects[this.context.project] ?? 0) + creditedSeconds;
    dayStats.languages[this.context.language] =
      (dayStats.languages[this.context.language] ?? 0) + creditedSeconds;

    return creditedSeconds;
  }

  public incrementFocusSession(nowDate: Date = new Date()): void {
    const todayKey = getLocalDateKey(nowDate);
    const dayStats = this.getOrCreateDay(todayKey);
    dayStats.focusSessionsCompleted += 1;
  }

  public pruneOldDays(nowDate: Date = new Date(), retainDays = DEFAULT_RETAIN_DAYS): void {
    const cutoffKey = shiftLocalDateKey(getLocalDateKey(nowDate), -Math.max(1, retainDays));
    for (const dateKey of Object.keys(this.store.days)) {
      if (dateKey < cutoffKey) {
        delete this.store.days[dateKey];
      }
    }
  }

  public getStoreData(): StatsStoreData {
    return this.store;
  }

  public toExportJson(): string {
    return JSON.stringify(this.store, null, 2);
  }

  public getSnapshot(
    dailyGoalMinutes: number,
    focus: FocusSnapshot,
    nowMs = Date.now(),
    nowDate: Date = new Date(nowMs)
  ): DashboardSnapshot {
    const todayKey = getLocalDateKey(nowDate);
    const today = this.store.days[todayKey] ?? createEmptyDailyStats(todayKey);
    const dailyGoalSeconds = Math.max(60, Math.round(dailyGoalMinutes * 60));
    const goalProgressPercent = Math.min(
      100,
      Math.round((today.totalSeconds / dailyGoalSeconds) * 100)
    );

    const last7Days: DaySummary[] = getLastNDaysKeys(nowDate, 7).map((dateKey) => {
      const entry = this.store.days[dateKey];
      return {
        date: dateKey,
        label: getShortDayLabel(dateKey),
        totalSeconds: entry?.totalSeconds ?? 0,
        focusSessionsCompleted: entry?.focusSessionsCompleted ?? 0,
      };
    });

    return {
      today: {
        ...today,
        projects: { ...today.projects },
        languages: { ...today.languages },
      },
      dailyGoalSeconds,
      goalProgressPercent,
      streakDays: calculateStreak(this.store.days, todayKey),
      last7Days,
      topProjects: rankBreakdown(today.projects, today.totalSeconds),
      topLanguages: rankBreakdown(today.languages, today.totalSeconds),
      focus,
      isTrackingActive: this.isActive(nowMs),
      activeProject: this.context.project,
      activeLanguage: this.context.language,
    };
  }

  private getOrCreateDay(dateKey: string): DailyStats {
    let existing = this.store.days[dateKey];
    if (!existing) {
      existing = createEmptyDailyStats(dateKey);
      this.store.days[dateKey] = existing;
    }
    return existing;
  }
}

function rankBreakdown(record: Record<string, number>, totalSeconds: number): RankedEntry[] {
  const safeTotal = totalSeconds > 0 ? totalSeconds : 1;
  return Object.entries(record)
    .filter(([, seconds]) => seconds > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, seconds]) => ({
      name,
      seconds,
      percent: Math.round((seconds / safeTotal) * 100),
    }));
}
