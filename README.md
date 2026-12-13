# Relay — intelligent work orchestration

**Plan smarter. Anticipate delays. Keep teams moving.**

Relay is an independent portfolio prototype for dependency-aware engineering project planning. The synthetic Launchpad release contains nine tasks across product, design, platform and quality teams. Instead of treating tasks as isolated checklist items, Relay models dependencies as a directed acyclic graph and recalculates schedule risk when plans change.

[Open the interactive demo source](relay-demo.html)

## Try it

Requires Node.js 22.13 or later; no third-party packages are needed.

```sh
npm test
npm start
```

Open http://localhost:3000. The server stores a versioned workspace in `relay.sqlite`. Use `RELAY_DB` or `PORT` to override defaults.

For a static demo, serve `web/` through any static server, or open the separately bundled `relay-demo.html` in a modern browser. The static version uses browser local storage (when allowed) instead of the API. All data is fictional. No external API keys are needed.

## A 60-second walkthrough

1. The sample release finishes on project day 20. One unfinished task is forecast late, and three are blocked by unfinished prerequisites.
2. In the What-if Lab, delay Workspace experience by three days. The forecast becomes day 23 and three downstream tasks move: integration, QA and release.
3. Delay Onboarding & documentation by three days. Its slack absorbs the delay, so the overall finish stays unchanged.
4. Open Dependencies to inspect the graph, then edit Customer discovery and try adding Release to beta as its prerequisite. The cycle is rejected before saving.
5. Create or edit a task and inspect Activity log. With the server running, changes persist in SQLite and stale concurrent writes return HTTP 409.

The Dependencies tab visualizes the task graph.

## Architecture

```mermaid
flowchart LR
  UI[Browser workspace] --> Engine[Shared graph and scheduling engine]
  UI --> Storage[Local storage in static mode]
  UI --> API[Node REST API in server mode]
  API --> Engine
  API --> DB[(SQLite versioned workspace)]
```

- **Frontend:** HTML, CSS, JavaScript ES modules, SVG graph and timeline, native dialog, keyboard-operable graph nodes.
- **Algorithm:** Kahn's topological sort rejects cycles; forward pass computes earliest start and finish; backward pass computes latest start and slack. Zero slack identifies critical tasks. The scheduling passes are O(V+E) time and space, excluding UI rendering and validation bookkeeping; simulation runs baseline and adjusted schedules.
- **Backend:** Node HTTP server, built-in SQLite, validated input and parameterized SQL. Version-checked atomic updates prevent silent lost writes.
- **Quality:** Node test runner covers graph logic and real HTTP/SQLite integration, including persistence after restart and conflicting writes. GitHub Actions runs tests on push and pull request.

## API

| Method | Endpoint | Result |
|---|---|---|
| GET | `/api/workspace` | Current tasks, activity and version |
| PUT | `/api/workspace` | Validate and save entire workspace if version matches |

PUT accepts `{tasks, events, version}`. Task fields are `id`, `title`, `owner`, `team`, `duration`, `due`, `status`, `deps`. `duration` and `due` are integer project days, and `deps` contains prerequisite IDs. Invalid graphs return 400; stale writes return 409. Activity records are demo-level client-submitted records, not tamper-proof audit logs.

## Deploy the static demo on GitHub Pages

1. Create a repository and push this project to its `main` branch.
2. In repository **Settings → Pages**, set Source to **GitHub Actions**.
3. Run **Publish static demo** in the Actions tab if it did not trigger automatically.
4. Open the URL shown in the deployment environment. Pages serves the static frontend only; the SQLite API needs a separate server deployment.

## Design decisions and limits

- The forecast is a deterministic earliest-start model from day zero, not an estimate based on historical data. It ignores calendars, resource capacity and actual progress; status drives blocked/risk labels separately.
- What-if simulations are non-mutating. No machine learning or external AI is claimed.
- This is a single synthetic workspace. There is no authentication, authorization, presence, real-time synchronization or production-grade audit log. The server binds to loopback by default; do not expose it publicly without those controls.
- SQLite stores a versioned JSON snapshot rather than normalized task tables, deliberately simplifying atomic workspace writes. A production system would likely use separate task, dependency, user and event tables.

Independent portfolio project; not affiliated with Asana.
