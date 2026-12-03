import * as crypto from 'crypto';
import * as vscode from 'vscode';
import { DashboardSnapshot } from '../core/types';

export interface DashboardCallbacks {
  onToggleFocus: () => void;
  onResetFocus: () => void;
  onExportStats: () => void;
  getSnapshot: () => DashboardSnapshot;
}

/**
 * Hosts the interactive FocusPulse analytics and focus timer Webview panel.
 */
export class FocusDashboardPanel implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;
  private readonly callbacks: DashboardCallbacks;

  constructor(callbacks: DashboardCallbacks) {
    this.callbacks = callbacks;
  }

  public show(): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.One);
      this.postSnapshot(this.callbacks.getSnapshot());
      return;
    }

    this.panel = vscode.window.createWebviewPanel(
      'focusPulse.dashboard',
      'FocusPulse Dashboard',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      }
    );

    this.panel.webview.html = buildWebviewHtml();

    this.panel.webview.onDidReceiveMessage((message: { type?: string }) => {
      switch (message.type) {
        case 'ready':
          this.postSnapshot(this.callbacks.getSnapshot());
          break;
        case 'toggleFocus':
          this.callbacks.onToggleFocus();
          break;
        case 'resetFocus':
          this.callbacks.onResetFocus();
          break;
        case 'exportStats':
          this.callbacks.onExportStats();
          break;
      }
    });

    this.panel.onDidDispose(() => {
      this.panel = undefined;
    });

    this.postSnapshot(this.callbacks.getSnapshot());
  }

  public postSnapshot(snapshot: DashboardSnapshot): void {
    if (!this.panel) {
      return;
    }
    void this.panel.webview.postMessage({
      type: 'snapshot',
      payload: snapshot,
    });
  }

  public dispose(): void {
    this.panel?.dispose();
    this.panel = undefined;
  }
}

function buildWebviewHtml(): string {
  const nonce = crypto.randomBytes(16).toString('hex');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';" />
  <title>FocusPulse Dashboard</title>
  <style nonce="${nonce}">
    :root {
      --bg: var(--vscode-editor-background);
      --fg: var(--vscode-editor-foreground);
      --muted: var(--vscode-descriptionForeground);
      --card: var(--vscode-editorWidget-background, rgba(127,127,127,0.08));
      --border: var(--vscode-widget-border, rgba(127,127,127,0.22));
      --accent: var(--vscode-button-background, #0e639c);
      --accent-fg: var(--vscode-button-foreground, #ffffff);
      --accent-hover: var(--vscode-button-hoverBackground, #1177bb);
      --secondary-bg: var(--vscode-button-secondaryBackground, rgba(127,127,127,0.2));
      --secondary-fg: var(--vscode-button-secondaryForeground, var(--fg));
      --bar-bg: rgba(127, 127, 127, 0.22);
      --good: #2ea043;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: var(--vscode-font-family, system-ui, -apple-system, sans-serif);
      color: var(--fg);
      background: var(--bg);
      line-height: 1.5;
    }
    .container {
      max-width: 960px;
      margin: 0 auto;
      display: grid;
      gap: 18px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .title-group h1 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 2px 0 0;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.78rem;
      border: 1px solid var(--border);
      background: var(--card);
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--muted);
    }
    .dot.active { background: var(--good); }
    .grid-top {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 14px;
    }
    .grid-two {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 14px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px;
    }
    .card-label {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .metric {
      font-size: 1.8rem;
      font-weight: 700;
      line-height: 1.2;
    }
    .metric-sub {
      margin-top: 6px;
      font-size: 0.82rem;
      color: var(--muted);
    }
    .progress-track {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: var(--bar-bg);
      overflow: hidden;
      margin-top: 10px;
    }
    .progress-fill {
      height: 100%;
      background: var(--accent);
      border-radius: 999px;
      transition: width 0.25s ease;
    }
    .focus-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
    }
    .clock {
      font-size: 2.3rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    button {
      border: none;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
    }
    button.primary {
      background: var(--accent);
      color: var(--accent-fg);
    }
    button.primary:hover {
      background: var(--accent-hover);
    }
    button.secondary {
      background: var(--secondary-bg);
      color: var(--secondary-fg);
    }
    .chart {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 10px;
      align-items: end;
      height: 160px;
      padding-top: 14px;
    }
    .chart-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      height: 100%;
      gap: 6px;
    }
    .chart-value {
      font-size: 0.72rem;
      color: var(--muted);
    }
    .chart-bar-wrap {
      width: 100%;
      max-width: 38px;
      flex: 1;
      display: flex;
      align-items: flex-end;
      background: var(--bar-bg);
      border-radius: 6px;
      overflow: hidden;
    }
    .chart-bar {
      width: 100%;
      background: var(--accent);
      border-radius: 6px 6px 0 0;
      min-height: 2px;
      transition: height 0.25s ease;
    }
    .chart-label {
      font-size: 0.78rem;
      color: var(--muted);
    }
    .list {
      display: grid;
      gap: 10px;
      margin-top: 10px;
    }
    .list-row {
      display: grid;
      gap: 4px;
    }
    .list-meta {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
    }
    .empty {
      font-size: 0.85rem;
      color: var(--muted);
      padding: 8px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="title-group">
        <h1>FocusPulse</h1>
        <p class="subtitle" id="activeContext">Waiting for activity...</p>
      </div>
      <div class="actions">
        <span class="badge"><span class="dot" id="statusDot"></span><span id="statusText">Idle</span></span>
        <button class="secondary" id="exportBtn">Export JSON</button>
      </div>
    </div>

    <div class="card focus-card">
      <div>
        <div class="card-label">Focus Session</div>
        <div class="clock" id="focusClock">25:00</div>
        <div class="metric-sub" id="focusStateLabel">Ready to start</div>
      </div>
      <div class="actions">
        <button class="primary" id="toggleFocusBtn">Start Focus</button>
        <button class="secondary" id="resetFocusBtn">Reset</button>
      </div>
    </div>

    <div class="grid-top">
      <div class="card">
        <div class="card-label">Today Coding</div>
        <div class="metric" id="todayTime">0s</div>
        <div class="progress-track"><div class="progress-fill" id="goalBar" style="width:0%"></div></div>
        <div class="metric-sub" id="goalLabel">0% of daily goal</div>
      </div>
      <div class="card">
        <div class="card-label">Coding Streak</div>
        <div class="metric" id="streakMetric">0 days</div>
        <div class="metric-sub">Consecutive active days</div>
      </div>
      <div class="card">
        <div class="card-label">Focus Completed</div>
        <div class="metric" id="sessionsMetric">0</div>
        <div class="metric-sub">Sessions finished today</div>
      </div>
    </div>

    <div class="card">
      <div class="card-label">Last 7 Days</div>
      <div class="chart" id="weeklyChart"></div>
    </div>

    <div class="grid-two">
      <div class="card">
        <div class="card-label">Top Projects Today</div>
        <div class="list" id="projectsList"></div>
      </div>
      <div class="card">
        <div class="card-label">Top Languages Today</div>
        <div class="list" id="languagesList"></div>
      </div>
    </div>
  </div>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();

    function formatDuration(totalSeconds) {
      const s = Math.max(0, Math.floor(totalSeconds));
      if (s < 60) return s + 's';
      const m = Math.floor(s / 60);
      const remS = s % 60;
      if (m < 60) return remS > 0 && m < 10 ? m + 'm ' + remS + 's' : m + 'm';
      const h = Math.floor(m / 60);
      const remM = m % 60;
      return remM > 0 ? h + 'h ' + remM + 'm' : h + 'h';
    }

    function formatClock(totalSeconds) {
      const s = Math.max(0, Math.ceil(totalSeconds));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
    }

    function renderBreakdown(containerId, items, emptyMessage) {
      const container = document.getElementById(containerId);
      container.replaceChildren();
      if (!items || items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = emptyMessage;
        container.appendChild(empty);
        return;
      }

      for (const item of items) {
        const row = document.createElement('div');
        row.className = 'list-row';

        const meta = document.createElement('div');
        meta.className = 'list-meta';

        const nameEl = document.createElement('span');
        nameEl.textContent = item.name;

        const timeEl = document.createElement('span');
        timeEl.textContent = formatDuration(item.seconds) + ' (' + item.percent + '%)';

        meta.appendChild(nameEl);
        meta.appendChild(timeEl);

        const track = document.createElement('div');
        track.className = 'progress-track';
        track.style.marginTop = '2px';

        const fill = document.createElement('div');
        fill.className = 'progress-fill';
        fill.style.width = Math.max(2, item.percent) + '%';

        track.appendChild(fill);
        row.appendChild(meta);
        row.appendChild(track);
        container.appendChild(row);
      }
    }

    function renderWeeklyChart(days) {
      const chart = document.getElementById('weeklyChart');
      chart.replaceChildren();
      const maxSeconds = Math.max(60, ...days.map((d) => d.totalSeconds));

      for (const day of days) {
        const col = document.createElement('div');
        col.className = 'chart-col';

        const val = document.createElement('div');
        val.className = 'chart-value';
        val.textContent = day.totalSeconds > 0 ? formatDuration(day.totalSeconds) : '-';

        const wrap = document.createElement('div');
        wrap.className = 'chart-bar-wrap';

        const bar = document.createElement('div');
        bar.className = 'chart-bar';
        const pct = day.totalSeconds > 0 ? Math.max(6, Math.round((day.totalSeconds / maxSeconds) * 100)) : 0;
        bar.style.height = pct + '%';

        const label = document.createElement('div');
        label.className = 'chart-label';
        label.textContent = day.label;

        wrap.appendChild(bar);
        col.appendChild(val);
        col.appendChild(wrap);
        col.appendChild(label);
        chart.appendChild(col);
      }
    }

    function renderSnapshot(s) {
      document.getElementById('activeContext').textContent =
        'Workspace: ' + s.activeProject + '  •  Language: ' + s.activeLanguage;

      const dot = document.getElementById('statusDot');
      dot.className = s.isTrackingActive ? 'dot active' : 'dot';
      document.getElementById('statusText').textContent = s.isTrackingActive ? 'Tracking' : 'Idle';

      document.getElementById('focusClock').textContent = formatClock(s.focus.remainingSeconds);

      const toggleBtn = document.getElementById('toggleFocusBtn');
      const stateLabel = document.getElementById('focusStateLabel');
      if (s.focus.status === 'running') {
        toggleBtn.textContent = 'Pause Focus';
        stateLabel.textContent = 'Stay in flow — session in progress';
      } else if (s.focus.status === 'paused') {
        toggleBtn.textContent = 'Resume Focus';
        stateLabel.textContent = 'Session paused';
      } else if (s.focus.status === 'completed') {
        toggleBtn.textContent = 'Start New Session';
        stateLabel.textContent = 'Session completed! Take a short break.';
      } else {
        toggleBtn.textContent = 'Start Focus';
        stateLabel.textContent = 'Ready to start';
      }

      document.getElementById('todayTime').textContent = formatDuration(s.today.totalSeconds);
      document.getElementById('goalBar').style.width = s.goalProgressPercent + '%';
      document.getElementById('goalLabel').textContent =
        s.goalProgressPercent + '% of ' + formatDuration(s.dailyGoalSeconds) + ' daily goal';

      document.getElementById('streakMetric').textContent =
        s.streakDays + (s.streakDays === 1 ? ' day' : ' days');
      document.getElementById('sessionsMetric').textContent = String(s.today.focusSessionsCompleted);

      renderWeeklyChart(s.last7Days);
      renderBreakdown('projectsList', s.topProjects, 'Start coding in a workspace to see project stats.');
      renderBreakdown('languagesList', s.topLanguages, 'Open a file to track language breakdown.');
    }

    document.getElementById('toggleFocusBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'toggleFocus' });
    });
    document.getElementById('resetFocusBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'resetFocus' });
    });
    document.getElementById('exportBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'exportStats' });
    });

    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'snapshot') {
        renderSnapshot(event.data.payload);
      }
    });

    vscode.postMessage({ type: 'ready' });
  </script>
</body>
</html>`;
}
