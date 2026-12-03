import * as vscode from 'vscode';
import { StatsStoreData } from '../core/types';

const STORE_KEY = 'focusPulse.stats.v1';

/**
 * Loads persisted FocusPulse stats from VS Code globalState.
 */
export function loadStatsStore(context: vscode.ExtensionContext): StatsStoreData {
  const raw = context.globalState.get<unknown>(STORE_KEY);
  if (
    raw &&
    typeof raw === 'object' &&
    'version' in raw &&
    (raw as StatsStoreData).version === 1 &&
    'days' in raw &&
    typeof (raw as StatsStoreData).days === 'object' &&
    (raw as StatsStoreData).days !== null
  ) {
    return raw as StatsStoreData;
  }
  return { version: 1, days: {} };
}

/**
 * Persists FocusPulse stats to VS Code globalState.
 */
export async function saveStatsStore(
  context: vscode.ExtensionContext,
  data: StatsStoreData
): Promise<void> {
  await context.globalState.update(STORE_KEY, data);
}
