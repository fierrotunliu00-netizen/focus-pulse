import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  calculateStreak,
  formatClock,
  formatDuration,
  getLastNDaysKeys,
  getLocalDateKey,
  shiftLocalDateKey,
} from '../core/timeUtils';
import { DailyStats } from '../core/types';

describe('timeUtils', () => {
  it('formats local date keys and shifts across month boundaries', () => {
    const date = new Date(2026, 2, 1); // 2026-03-01
    assert.equal(getLocalDateKey(date), '2026-03-01');
    assert.equal(shiftLocalDateKey('2026-03-01', -1), '2026-02-28');
    assert.equal(shiftLocalDateKey('2026-02-28', 1), '2026-03-01');
  });

  it('builds ordered N-day keys ending at target date', () => {
    const keys = getLastNDaysKeys(new Date(2026, 11, 4), 4);
    assert.deepEqual(keys, ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
  });

  it('formats durations and digital clocks cleanly', () => {
    assert.equal(formatDuration(0), '0s');
    assert.equal(formatDuration(45), '45s');
    assert.equal(formatDuration(125), '2m 5s');
    assert.equal(formatDuration(900), '15m');
    assert.equal(formatDuration(5400), '1h 30m');
    assert.equal(formatClock(1500), '25:00');
    assert.equal(formatClock(65), '01:05');
  });

  it('calculates streak from today or yesterday when today has not yet met threshold', () => {
    const mkDay = (date: string, totalSeconds: number): DailyStats => ({
      date,
      totalSeconds,
      focusSessionsCompleted: 0,
      projects: {},
      languages: {},
    });

    const days: Record<string, DailyStats> = {
      '2026-12-01': mkDay('2026-12-01', 300),
      '2026-12-02': mkDay('2026-12-02', 600),
      '2026-12-03': mkDay('2026-12-03', 120),
    };

    assert.equal(calculateStreak(days, '2026-12-04', 60), 3);

    days['2026-12-04'] = mkDay('2026-12-04', 180);
    assert.equal(calculateStreak(days, '2026-12-04', 60), 4);
  });
});
