import * as vscode from 'vscode';
import { formatClock, formatDuration } from '../core/timeUtils';
import { DashboardSnapshot } from '../core/types';

/**
 * Manages FocusPulse status bar items for coding time and the focus timer.
 */
export class FocusStatusBar implements vscode.Disposable {
  private readonly timeItem: vscode.StatusBarItem;
  private readonly focusItem: vscode.StatusBarItem;

  constructor() {
    this.timeItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    this.timeItem.command = 'focusPulse.openDashboard';
    this.timeItem.name = 'FocusPulse Coding Time';

    this.focusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
    this.focusItem.command = 'focusPulse.toggleFocusSession';
    this.focusItem.name = 'FocusPulse Timer';

    this.timeItem.show();
    this.focusItem.show();
  }

  public update(snapshot: DashboardSnapshot): void {
    const todayFormatted = formatDuration(snapshot.today.totalSeconds);
    const activeIcon = snapshot.isTrackingActive ? '$(pulse)' : '$(clock)';
    this.timeItem.text = `${activeIcon} ${todayFormatted} (${snapshot.goalProgressPercent}%)`;
    this.timeItem.tooltip = [
      `FocusPulse — Today: ${todayFormatted}`,
      `Daily Goal: ${snapshot.goalProgressPercent}% (${formatDuration(snapshot.dailyGoalSeconds)})`,
      `Streak: ${snapshot.streakDays} day(s)`,
      `Project: ${snapshot.activeProject} (${snapshot.activeLanguage})`,
      'Click to open FocusPulse Dashboard',
    ].join('\n');

    const { status, remainingSeconds } = snapshot.focus;
    const clock = formatClock(remainingSeconds);

    if (status === 'running') {
      this.focusItem.text = `$(debug-pause) Focus ${clock}`;
      this.focusItem.tooltip = 'Focus session running — click to pause';
    } else if (status === 'paused') {
      this.focusItem.text = `$(play) Paused ${clock}`;
      this.focusItem.tooltip = 'Focus session paused — click to resume';
    } else if (status === 'completed') {
      this.focusItem.text = `$(check) Focus Done`;
      this.focusItem.tooltip = 'Focus session complete — click to start a new session';
    } else {
      this.focusItem.text = `$(play) Focus ${clock}`;
      this.focusItem.tooltip = 'Click to start a FocusPulse session';
    }
  }

  public dispose(): void {
    this.timeItem.dispose();
    this.focusItem.dispose();
  }
}
