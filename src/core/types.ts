/**
 * Aggregated coding activity for a single local calendar day.
 */
export interface DailyStats {
  /** Local date key formatted as YYYY-MM-DD. */
  date: string;
  /** Total active coding time in seconds. */
  totalSeconds: number;
  /** Number of completed focus timer sessions on this day. */
  focusSessionsCompleted: number;
  /** Active coding seconds grouped by workspace or project name. */
  projects: Record<string, number>;
  /** Active coding seconds grouped by VS Code language ID. */
  languages: Record<string, number>;
}

/**
 * Serializable root payload persisted to VS Code globalState.
 */
export interface StatsStoreData {
  version: 1;
  days: Record<string, DailyStats>;
}

/**
 * Active editor context associated with incoming coding ticks.
 */
export interface ActivityContext {
  project: string;
  language: string;
}

export type FocusStatus = 'idle' | 'running' | 'paused' | 'completed';

/**
 * Current state of the Pomodoro-style focus timer.
 */
export interface FocusSnapshot {
  status: FocusStatus;
  durationSeconds: number;
  remainingSeconds: number;
}

/**
 * Ranked breakdown item for top projects or languages.
 */
export interface RankedEntry {
  name: string;
  seconds: number;
  percent: number;
}

/**
 * Summary entry for multi-day chart visualization.
 */
export interface DaySummary {
  date: string;
  label: string;
  totalSeconds: number;
  focusSessionsCompleted: number;
}

/**
 * Complete view model consumed by the status bar and Webview dashboard.
 */
export interface DashboardSnapshot {
  today: DailyStats;
  dailyGoalSeconds: number;
  goalProgressPercent: number;
  streakDays: number;
  last7Days: DaySummary[];
  topProjects: RankedEntry[];
  topLanguages: RankedEntry[];
  focus: FocusSnapshot;
  isTrackingActive: boolean;
  activeProject: string;
  activeLanguage: string;
}
