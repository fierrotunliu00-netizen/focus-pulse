import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { TrackerEngine } from '../core/trackerEngine';

describe('TrackerEngine', () => {
  it('credits active coding seconds per project and language', () => {
    const startMs = new Date(2026, 11, 4, 10, 0, 0).getTime();
    const engine = new TrackerEngine(undefined, 60, startMs);

    engine.recordActivity(startMs, { project: 'focus-pulse', language: 'typescript' });
    const credited = engine.tick(startMs + 3000, new Date(startMs + 3000));

    assert.equal(credited, 3);
    const snapshot = engine.getSnapshot(
      120,
      { status: 'idle', durationSeconds: 1500, remainingSeconds: 1500 },
      startMs + 3000,
      new Date(startMs + 3000)
    );
    assert.equal(snapshot.today.totalSeconds, 3);
    assert.equal(snapshot.today.projects['focus-pulse'], 3);
    assert.equal(snapshot.today.languages.typescript, 3);
  });

  it('pauses tracking when window loses focus or user goes idle', () => {
    const startMs = new Date(2026, 11, 4, 10, 0, 0).getTime();
    const engine = new TrackerEngine(undefined, 20, startMs);

    engine.setWindowFocused(false, startMs + 1000);
    assert.equal(engine.tick(startMs + 5000, new Date(startMs + 5000)), 0);

    engine.setWindowFocused(true, startMs + 6000);
    assert.equal(engine.tick(startMs + 9000, new Date(startMs + 9000)), 3);

    // Jump past the 20s idle timeout without any recorded activity
    assert.equal(engine.tick(startMs + 35000, new Date(startMs + 35000)), 0);
  });

  it('caps large tick jumps to protect against OS sleep', () => {
    const startMs = new Date(2026, 11, 4, 10, 0, 0).getTime();
    const engine = new TrackerEngine(undefined, 120, startMs);

    engine.recordActivity(startMs + 60000, { project: 'api', language: 'go' });
    const credited = engine.tick(startMs + 60000, new Date(startMs + 60000));

    assert.equal(credited, 5);
  });
});
