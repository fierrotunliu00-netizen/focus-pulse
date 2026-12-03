import * as vscode from 'vscode';
import { FocusTimer } from './core/focusTimer';
import { TrackerEngine } from './core/trackerEngine';
import { ActivityContext, DashboardSnapshot } from './core/types';
import { FocusDashboardPanel } from './vscode/dashboardPanel';
import { FocusStatusBar } from './vscode/statusBar';
import { loadStatsStore, saveStatsStore } from './vscode/storage';

const PERSIST_INTERVAL_TICKS = 15;

interface FocusPulseConfig {
  idleTimeoutSeconds: number;
  focusDurationMinutes: number;
  dailyGoalMinutes: number;
}

let activeInterval: NodeJS.Timeout | undefined;
let persistHook: (() => Promise<void>) | undefined;

export function activate(context: vscode.ExtensionContext): void {
  const config = readConfig();
  const initialStore = loadStatsStore(context);
  const tracker = new TrackerEngine(initialStore, config.idleTimeoutSeconds);
  tracker.pruneOldDays();

  const focusTimer = new FocusTimer(config.focusDurationMinutes);
  const statusBar = new FocusStatusBar();

  const getSnapshot = (): DashboardSnapshot => {
    const currentConfig = readConfig();
    return tracker.getSnapshot(currentConfig.dailyGoalMinutes, focusTimer.getSnapshot());
  };

  const refreshViews = (): void => {
    const snapshot = getSnapshot();
    statusBar.update(snapshot);
    dashboardPanel.postSnapshot(snapshot);
  };

  const persist = async (): Promise<void> => {
    await saveStatsStore(context, tracker.getStoreData());
  };
  persistHook = persist;

  const toggleFocus = (): void => {
    focusTimer.toggle();
    refreshViews();
  };

  const resetFocus = (): void => {
    focusTimer.reset();
    refreshViews();
  };

  const exportStats = async (): Promise<void> => {
    const doc = await vscode.workspace.openTextDocument({
      language: 'json',
      content: tracker.toExportJson(),
    });
    await vscode.window.showTextDocument(doc);
  };

  const dashboardPanel = new FocusDashboardPanel({
    onToggleFocus: toggleFocus,
    onResetFocus: resetFocus,
    onExportStats: () => void exportStats(),
    getSnapshot,
  });

  // Seed initial context from active editor if one is already open.
  tracker.setWindowFocused(vscode.window.state.focused);
  tracker.recordActivity(Date.now(), resolveActivityContext(vscode.window.activeTextEditor));
  refreshViews();

  let ticksSincePersist = 0;
  activeInterval = setInterval(() => {
    const nowMs = Date.now();
    const credited = tracker.tick(nowMs);
    const completedFocus = focusTimer.tick(nowMs);

    if (completedFocus) {
      tracker.incrementFocusSession(new Date(nowMs));
      void persist();
      void vscode.window
        .showInformationMessage(
          'FocusPulse: Focus session complete! Ready for a short break?',
          'Open Dashboard',
          'Start Another'
        )
        .then((choice) => {
          if (choice === 'Open Dashboard') {
            dashboardPanel.show();
          } else if (choice === 'Start Another') {
            focusTimer.start();
            refreshViews();
          }
        });
    }

    refreshViews();

    ticksSincePersist += 1;
    if (credited > 0 && ticksSincePersist >= PERSIST_INTERVAL_TICKS) {
      ticksSincePersist = 0;
      void persist();
    }
  }, 1000);

  context.subscriptions.push(
    statusBar,
    dashboardPanel,
    {
      dispose: () => {
        if (activeInterval) {
          clearInterval(activeInterval);
          activeInterval = undefined;
        }
      },
    },
    vscode.window.onDidChangeWindowState((state) => {
      tracker.setWindowFocused(state.focused);
      refreshViews();
    }),
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      tracker.recordActivity(Date.now(), resolveActivityContext(editor));
      refreshViews();
    }),
    vscode.window.onDidChangeTextEditorSelection((event) => {
      tracker.recordActivity(Date.now(), resolveActivityContext(event.textEditor));
    }),
    vscode.workspace.onDidSaveTextDocument((document) => {
      tracker.recordActivity(Date.now(), resolveDocumentContext(document));
      void persist();
    }),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('focusPulse')) {
        const nextConfig = readConfig();
        tracker.setIdleTimeoutSeconds(nextConfig.idleTimeoutSeconds);
        focusTimer.setDurationMinutes(nextConfig.focusDurationMinutes);
        refreshViews();
      }
    }),
    vscode.commands.registerCommand('focusPulse.openDashboard', () => {
      dashboardPanel.show();
    }),
    vscode.commands.registerCommand('focusPulse.toggleFocusSession', toggleFocus),
    vscode.commands.registerCommand('focusPulse.resetFocusSession', resetFocus),
    vscode.commands.registerCommand('focusPulse.exportStats', exportStats)
  );
}

export async function deactivate(): Promise<void> {
  if (activeInterval) {
    clearInterval(activeInterval);
    activeInterval = undefined;
  }
  if (persistHook) {
    await persistHook();
  }
}

function readConfig(): FocusPulseConfig {
  const cfg = vscode.workspace.getConfiguration('focusPulse');
  return {
    idleTimeoutSeconds: cfg.get<number>('idleTimeoutSeconds', 120),
    focusDurationMinutes: cfg.get<number>('focusDurationMinutes', 25),
    dailyGoalMinutes: cfg.get<number>('dailyGoalMinutes', 120),
  };
}

function resolveActivityContext(editor?: vscode.TextEditor): ActivityContext {
  if (!editor) {
    const firstWorkspace = vscode.workspace.workspaceFolders?.[0];
    return {
      project: firstWorkspace?.name ?? 'No Workspace',
      language: 'plaintext',
    };
  }
  return resolveDocumentContext(editor.document);
}

function resolveDocumentContext(document: vscode.TextDocument): ActivityContext {
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
  const fallbackFolder = vscode.workspace.workspaceFolders?.[0];
  return {
    project: workspaceFolder?.name ?? fallbackFolder?.name ?? 'Scratch Files',
    language: document.languageId || 'plaintext',
  };
}
