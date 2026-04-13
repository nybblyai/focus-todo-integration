# Focus To-Do Integration

Reverse-engineered Node client for interacting with Focus To-Do backends used by the Chrome extension.

## What we know

- Login endpoint: `POST https://app.hk1.focustodo.net/v63/user/login`
- Primary mutation endpoint: `POST https://app.hk1.focustodo.net/v64/sync`
- Probe/config endpoints observed:
  - `GET /v65/access`
  - `GET /v60/property?client=chrome`
- Pomodoro lifecycle also touches:
  - `POST /v61/user`
  - `POST /v63/user`
- Requests are `application/x-www-form-urlencoded`
- Sync payload carries JSON-encoded arrays for:
  - `projects`
  - `tasks`
  - `subtasks`
  - `pomodoros`
  - `schedules`

## Current model assumptions

- Normal projects use `type: 1000`
- Labels/tags use `type: 3000`
- Task labels are stored in `task.tags` as a comma-separated list of label ids
- Session/auth context relies on values captured by the extension, including:
  - `uid`
  - `pid`
  - `acct`
  - `name`
  - `jsessionid` (observed in extension storage, not yet fully wired here)

## Scope of this scaffold

This project currently provides:
- server probing
- login
- sync request construction
- helpers to build projects, labels, tasks, subtasks
- pomodoro start/stop hooks based on observed backend calls
- delta reads plus current-state reconstruction
- compact task summaries by view, project, and label
- a small CLI surface for local experimentation

## CLI usage

Set env vars for an authenticated session when using sync and pomodoro operations:

- `FOCUS_TODO_ACCT`
- `FOCUS_TODO_NAME`
- `FOCUS_TODO_PID`
- `FOCUS_TODO_UID`
- `FOCUS_TODO_JSESSIONID` (currently stored, not yet actively applied)
- optional: `FOCUS_TODO_CLIENT_ID`

### How to get env values from the logged-in extension

Open the Focus To-Do extension UI, open DevTools for that extension page, then run this in the console:

```js
JSON.stringify({
  FOCUS_TODO_ACCT: localStorage.getItem('cookie.ACCT'),
  FOCUS_TODO_NAME: localStorage.getItem('cookie.NAME'),
  FOCUS_TODO_PID: localStorage.getItem('cookie.PID'),
  FOCUS_TODO_UID: localStorage.getItem('cookie.UID'),
  FOCUS_TODO_JSESSIONID: localStorage.getItem('cookie.JSESSIONID')
}, null, 2)
```

Store them in a local `.env` file at the repo root:

```env
FOCUS_TODO_ACCT=...
FOCUS_TODO_NAME=...
FOCUS_TODO_PID=...
FOCUS_TODO_UID=...
FOCUS_TODO_JSESSIONID=...
```

Then run commands through the helper wrapper that loads `.env`:

```bash
./scripts/run-with-env.sh src/cli.js create-project --name "Focus MCP"
```

For read summaries, timestamps can be omitted after the client has learned checkpoints from prior reads. Checkpoints are stored locally under `.focus-todo/checkpoints.json` and are not committed.

Examples:

```bash
npm run cli -- probe
npm run cli -- login --account you@example.com --password '...'
npm run cli -- create-project --name "Focus MCP"
npm run cli -- create-label --name "backend"
npm run cli -- create-task --name "Map sync payloads" --projectId PROJECT_ID --estimate 1
npm run cli -- create-subtask --task '{"id":"TASK_ID"}' --name "child"
npm run cli -- attach-labels --task '{"id":"TASK_ID","tags":""}' --labels LABEL_ID
npm run cli -- mark-done --task '{"id":"TASK_ID"}'
npm run cli -- start-pomodoro
npm run cli -- pause-pomodoro
npm run cli -- resume-pomodoro
npm run cli -- stop-pomodoro
npm run cli -- summary --view today
npm run cli -- summary --view tomorrow
npm run cli -- summary --view this-week
npm run cli -- summary --view planned
npm run cli -- summary --view completed
npm run cli -- summary --view tasks
npm run cli -- summary --view project --projectId PROJECT_ID
npm run cli -- summary --view label --labelId LABEL_ID
```

## Important caveats

- This is based on reverse-engineered traffic, not official API docs.
- Response parsing is intentionally conservative.
- Some fields may need refinement after more captures.
- Do not commit credentials, cookies, or extension storage dumps.

## Skill sources

Tracked skill copy in this repo:
- `skill/SKILL.md`
- `skill/references/usage.md`

Workspace skill path used by OpenClaw right now:
- `/home/openclaw/.openclaw/workspace-personal-os/skills/focus-todo`

For now, the workspace skill is the live OpenClaw entry point, and the in-repo `skill/` directory is the versioned source copy.

Sync repo skill -> live workspace skill with:

```bash
./scripts/sync-skill.sh
```

## Next steps

- Remove manual timestamp selection by introducing automatic reconstruction checkpoints
- Add response decoding for sync reconciliation
- Confirm task completion and pause/resume semantics
- Add label attach/detach convenience helpers
- Wrap this as an OpenClaw plugin or provider surface
