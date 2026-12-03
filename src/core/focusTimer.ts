import { FocusSnapshot, FocusStatus } from './types';

/**
 * Deterministic Pomodoro-style countdown timer decoupled from timers/UI.
 */
export class FocusTimer {
  private status: FocusStatus = 'idle';
  private durationSeconds: number;
  private remainingSeconds: number;
  private endTimeMs: number | null = null;

  constructor(durationMinutes = 25) {
    this.durationSeconds = clampDurationSeconds(durationMinutes);
    this.remainingSeconds = this.durationSeconds;
  }

  public setDurationMinutes(durationMinutes: number): void {
    this.durationSeconds = clampDurationSeconds(durationMinutes);
    if (this.status === 'idle' || this.status === 'completed') {
      this.remainingSeconds = this.durationSeconds;
    }
  }

  public start(nowMs = Date.now()): void {
    if (this.status === 'running') {
      return;
    }
    if (this.status === 'idle' || this.status === 'completed' || this.remainingSeconds <= 0) {
      this.remainingSeconds = this.durationSeconds;
    }
    this.endTimeMs = nowMs + this.remainingSeconds * 1000;
    this.status = 'running';
  }

  public pause(nowMs = Date.now()): void {
    if (this.status !== 'running' || this.endTimeMs === null) {
      return;
    }
    this.remainingSeconds = Math.max(0, Math.ceil((this.endTimeMs - nowMs) / 1000));
    this.endTimeMs = null;
    this.status = 'paused';
  }

  public toggle(nowMs = Date.now()): FocusStatus {
    if (this.status === 'running') {
      this.pause(nowMs);
    } else {
      this.start(nowMs);
    }
    return this.status;
  }

  public reset(): void {
    this.status = 'idle';
    this.endTimeMs = null;
    this.remainingSeconds = this.durationSeconds;
  }

  /**
   * Advances the timer and returns `true` only on the tick that completes the session.
   */
  public tick(nowMs = Date.now()): boolean {
    if (this.status !== 'running' || this.endTimeMs === null) {
      return false;
    }
    const remaining = Math.max(0, Math.ceil((this.endTimeMs - nowMs) / 1000));
    this.remainingSeconds = remaining;

    if (remaining <= 0) {
      this.status = 'completed';
      this.endTimeMs = null;
      return true;
    }
    return false;
  }

  public getSnapshot(nowMs = Date.now()): FocusSnapshot {
    if (this.status === 'running' && this.endTimeMs !== null) {
      this.remainingSeconds = Math.max(0, Math.ceil((this.endTimeMs - nowMs) / 1000));
    }
    return {
      status: this.status,
      durationSeconds: this.durationSeconds,
      remainingSeconds: this.remainingSeconds,
    };
  }
}

function clampDurationSeconds(durationMinutes: number): number {
  const safeMinutes = Math.min(180, Math.max(1, Math.round(durationMinutes)));
  return safeMinutes * 60;
}
