---
name: focus-todo
description: Interact with the reverse-engineered Focus To-Do backend through the local focus-todo-integration project. Use when creating or updating Focus To-Do projects, labels, tasks, subtasks, task completion, or pomodoro state, and when testing or iterating on the Focus To-Do integration before promoting it into an OpenClaw plugin.
---

# Focus To-Do

Use the local integration repo as the execution surface:
- `/home/openclaw/.openclaw/workspace-personal-os/projects/focus-todo-integration`

Read `references/usage.md` when you need the current CLI commands, env vars, or backend notes.

## Workflow

1. Confirm the user wants a Focus To-Do operation or wants to improve the integration.
2. Prefer the local integration CLI for real operations before editing code.
3. If auth-backed commands are needed, verify the required `FOCUS_TODO_*` env vars are present in the shell context or ask the user to provide the missing session values.
4. Treat the skill as an evolving spec while the app is still unstable: reflect findings, document new backend behavior, and leave clear TODOs where assumptions are still provisional.
5. For product work on the integration itself, edit the repo in `projects/focus-todo-integration`, run tests, and keep changes small and reviewable.
6. If the repo skill is updated, sync it into the live workspace skill with `./scripts/sync-skill.sh` from the repo root.
7. If a requested operation is unsupported, implement it in the integration repo first, then test it through the CLI.

## Current command surface

Run commands from:
- `/home/openclaw/.openclaw/workspace-personal-os/projects/focus-todo-integration`

Typical commands:
- `node src/cli.js probe`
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

## Guardrails

- Do not write credentials into repo files, tests, or commits.
- Do not paste raw captured passwords, cookies, or localStorage dumps back into chat.
- Keep reverse-engineered assumptions labeled clearly in code and docs.
- Prefer reflective documentation over false certainty while the backend contract is still moving.
- Prefer the skill + CLI path for now; treat plugin work as a later promotion step after the flows are stable.
