# Focus To-Do integration reference

Repo:
- `/home/openclaw/.openclaw/workspace-personal-os/projects/focus-todo-integration`

Current capabilities in the integration repo:
- probe servers
- login request shaping
- delta reads
- current-state reconstruction
- compact task summaries by view
- create project
- create label
- create task
- create subtask
- update task fields
- attach labels
- mark task done
- start, pause, resume, stop pomodoro

Current CLI examples:
- `node src/cli.js probe`
- `node src/cli.js summary --view today --timestamps 1,1776073511865`
- `node src/cli.js summary --view tomorrow --timestamps 1,1776073511865`
- `node src/cli.js summary --view this-week --timestamps 1,1776073511865`
- `node src/cli.js summary --view planned --timestamps 1,1776073511865`
- `node src/cli.js summary --view completed --timestamps 1,1776073511865`
- `node src/cli.js summary --view project --projectId PROJECT_ID --timestamps 1,1776073511865`
- `node src/cli.js summary --view label --labelId LABEL_ID --timestamps 1,1776073511865`
- `node src/cli.js create-project --name "Focus MCP"`
- `node src/cli.js create-label --name "backend"`
- `node src/cli.js create-task --name "Map sync payloads" --projectId PROJECT_ID`
- `node src/cli.js create-subtask --task '{"id":"TASK_ID"}' --name "child"`
- `node src/cli.js attach-labels --task '{"id":"TASK_ID","tags":""}' --labels LABEL_ID`
- `node src/cli.js mark-done --task '{"id":"TASK_ID"}'`
- `node src/cli.js start-pomodoro`
- `node src/cli.js pause-pomodoro`
- `node src/cli.js resume-pomodoro`
- `node src/cli.js stop-pomodoro`

Required session env vars for authenticated operations:
- `FOCUS_TODO_ACCT`
- `FOCUS_TODO_NAME`
- `FOCUS_TODO_PID`
- `FOCUS_TODO_UID`
- optional for future use: `FOCUS_TODO_JSESSIONID`
- optional override: `FOCUS_TODO_CLIENT_ID`

How to extract them from the logged-in extension:
- Open the Focus To-Do extension page
- Open DevTools for that page
- Run:

```js
JSON.stringify({
  FOCUS_TODO_ACCT: localStorage.getItem('cookie.ACCT'),
  FOCUS_TODO_NAME: localStorage.getItem('cookie.NAME'),
  FOCUS_TODO_PID: localStorage.getItem('cookie.PID'),
  FOCUS_TODO_UID: localStorage.getItem('cookie.UID'),
  FOCUS_TODO_JSESSIONID: localStorage.getItem('cookie.JSESSIONID')
}, null, 2)
```

Recommended local storage for testing:
- save them in `/home/openclaw/.openclaw/workspace-personal-os/projects/focus-todo-integration/.env`
- run commands with `./scripts/run-with-env.sh src/cli.js ...`

Reverse-engineered backend behavior:
- Login: `POST https://app.hk1.focustodo.net/v63/user/login`
- Sync: `POST https://app.hk1.focustodo.net/v64/sync`
- `/v64/sync` behaves as a delta feed keyed by `timestamp`, not a naive fetch-all endpoint
- Current-state reads require reconstructing objects across sync history and filtering out deleted items
- Pomodoro lifecycle also touches:
  - `POST /v61/user`
  - `POST /v63/user`
- Normal projects use `type: 1000`
- Labels use `type: 3000`
- `task.tags` is a comma-separated string of label ids
- Current timestamp usage is still manual and should be automated later
