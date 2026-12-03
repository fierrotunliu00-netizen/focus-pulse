# FocusPulse — VS Code Coding Time & Focus Tracker

![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?style=flat-square&logo=github-actions&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![VS Code](https://img.shields.io/badge/VS%20Code-%5E1.85.0-007ACC?style=flat-square&logo=visual-studio-code&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**FocusPulse** is a lightweight, privacy-first VS Code extension written in TypeScript that tracks active coding time per project and programming language, pairs it with a built-in Focus Timer (Pomodoro), and visualizes your 7-day productivity and coding streaks inside an interactive dashboard.

All metrics stay **100% local** in VS Code's `globalState` — no external accounts, telemetry, or runtime dependencies required.

---

## Key Features

- **Automatic Active-Time Tracking:** Measures real coding activity (editor switches, typing/selection, saves) and pauses automatically when VS Code loses focus or crosses the configurable idle timeout.
- **Sleep-Safe Tick Guard:** Caps elapsed tick deltas so OS sleep/hibernate never inflates your daily totals.
- **Built-in Focus Timer:** Start, pause, resume, and reset focus sessions straight from the status bar or dashboard, with completion notifications.
- **Interactive Dashboard Webview:** Native VS Code theme-aware UI with:
  - Daily goal progress bar and consecutive active-day streak counter
  - 7-day coding activity bar chart
  - Top Projects and Top Languages breakdown
  - One-click **Export JSON** for your full history
- **Zero Runtime Dependencies:** Built purely with TypeScript, Node 22 native test runner, and the official VS Code Extension API.

---

## Architecture

Core tracking and timer logic live in `src/core/` with zero `vscode` imports so every edge case is deterministically unit-tested.

```mermaid
flowchart LR
  A["VS Code Editor Events"] --> B["TrackerEngine (src/core)"]
  C["1s Tick Loop"] --> B
  C --> D["FocusTimer (src/core)"]
  B --> E["globalState Storage"]
  B --> F["Status Bar & Webview Dashboard"]
  D --> F
```

---

## Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`):

| Command | Description |
| --- | --- |
| `FocusPulse: Open Focus Dashboard` | Opens the interactive analytics and focus timer Webview |
| `FocusPulse: Start / Pause Focus Session` | Toggles the Pomodoro focus countdown |
| `FocusPulse: Reset Focus Session` | Resets the active timer back to default duration |
| `FocusPulse: Export Stats as JSON` | Opens your tracked stats history in a formatted JSON editor |

---

## Configuration

Customize behavior in VS Code Settings (`Ctrl+,`):

| Setting | Default | Description |
| --- | --- | --- |
| `focusPulse.idleTimeoutSeconds` | `120` | Seconds of inactivity before active coding tracking pauses |
| `focusPulse.focusDurationMinutes` | `25` | Default duration in minutes for a FocusPulse session |
| `focusPulse.dailyGoalMinutes` | `120` | Daily coding goal in minutes used for progress & streaks |

---

## Local Development

```bash
git clone https://github.com/<your-username>/focus-pulse.git
cd focus-pulse
npm install
npm run compile
npm test
```

To run the extension live inside VS Code:
1. Open the `focus-pulse` folder in VS Code.
2. Press **`F5`** to launch the **Extension Development Host** (uses `.vscode/launch.json`).
3. Look at the bottom-left Status Bar for the FocusPulse coding time & timer items, or run **`FocusPulse: Open Focus Dashboard`**.

---

## Project Structure

```text
focus-pulse/
├── .github/workflows/ci.yml   # GitHub Actions typecheck, build, and tests
├── .vscode/                   # F5 Extension Host debug & build tasks
├── src/
│   ├── core/                  # Pure TypeScript domain logic (zero VS Code deps)
│   │   ├── focusTimer.ts
│   │   ├── timeUtils.ts
│   │   ├── trackerEngine.ts
│   │   └── types.ts
│   ├── vscode/                # VS Code integration (StatusBar, Webview, Storage)
│   │   ├── dashboardPanel.ts
│   │   ├── statusBar.ts
│   │   └── storage.ts
│   ├── test/                  # Unit tests using Node's native test runner
│   └── extension.ts           # Extension entrypoint & event wiring
├── package.json
└── tsconfig.json
```

---

## License

MIT — see [LICENSE](LICENSE).
