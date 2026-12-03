import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { FocusTimer } from '../core/focusTimer';

describe('FocusTimer', () => {
  it('runs, pauses, resumes, and completes exactly once', () => {
    const timer = new FocusTimer(1); // 60 seconds
    const t0 = 1_000_000;

    timer.start(t0);
    assert.equal(timer.tick(t0 + 20_000), false);
    assert.equal(timer.getSnapshot(t0 + 20_000).remainingSeconds, 40);

    timer.pause(t0 + 25_000);
    assert.equal(timer.getSnapshot(t0 + 40_000).status, 'paused');
    assert.equal(timer.getSnapshot(t0 + 40_000).remainingSeconds, 35);

    timer.start(t0 + 50_000);
    assert.equal(timer.tick(t0 + 85_000), true);
    assert.equal(timer.getSnapshot(t0 + 85_000).status, 'completed');
    assert.equal(timer.getSnapshot(t0 + 85_000).remainingSeconds, 0);

    // Subsequent ticks must not fire completion again
    assert.equal(timer.tick(t0 + 90_000), false);
  });

  it('resets back to idle with full configured duration', () => {
    const timer = new FocusTimer(25);
    const t0 = 5_000_000;

    timer.start(t0);
    timer.tick(t0 + 10_000);
    timer.reset();

    const snapshot = timer.getSnapshot(t0 + 10_000);
    assert.equal(snapshot.status, 'idle');
    assert.equal(snapshot.remainingSeconds, 1500);
  });
});
