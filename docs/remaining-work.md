# Focus To-Do Integration Remaining Work

## Status summary
The integration is already usable for live reads and core task operations, but it is not fully hardened yet.

Working now:
- live reads from Focus To-Do
- summary views (`today`, `tomorrow`, `this-week`, `planned`, `completed`, `tasks`)
- create project
- create label
- create task
- create subtask
- update task fields
- mark task done
- attach labels
- start, pause, resume, stop pomodoro
- checkpoint-based reconstruction for reads

## Remaining feature and hardening work

### 1. Proper subtask completion helper
Current state:
- subtasks can be read
- subtasks can be created
- subtask completion is possible only through low-level field updates, not a first-class helper/CLI command

Needed:
- add `mark-subtask-done` helper in client
- expose `mark-subtask-done` in CLI
- verify whether parent task completion should auto-close subtasks or stay independent

### 2. Sync response decoding and reconciliation
Current state:
- requests and reads work
- write flows mostly trust the request payload and basic success behavior

Needed:
- decode sync responses more explicitly
- reconcile created/updated objects from backend responses
- improve visibility into backend-confirmed state after writes
- reduce ambiguity when backend behavior drifts

### 3. Confirm task completion semantics end-to-end
Current state:
- `mark-done` works for tasks in practice
- edge-case behavior is still not fully documented

Needed:
- verify recurrence behavior after completion
- verify task state transitions across active/completed views
- verify how completed parent tasks interact with open subtasks
- document confirmed backend contract

### 4. Confirm pause/resume pomodoro semantics end-to-end
Current state:
- start, pause, resume, stop commands exist
- behavior is based on observed network traffic and current successful calls

Needed:
- validate pause vs stop semantics in the backend
- validate resume behavior after pause
- confirm whether task-linked pomodoro state needs extra fields or sync steps
- document observed backend truth clearly

### 5. Label detach/remove convenience helper
Current state:
- attaching labels works
- detaching labels requires manual field manipulation

Needed:
- add helper to remove one or more labels cleanly
- expose CLI command for detach/remove
- verify tag ordering and merge behavior

### 6. Finish wiring session/auth details
Current state:
- `FOCUS_TODO_JSESSIONID` is stored in env/setup docs
- it is not yet actively applied in request handling

Needed:
- confirm whether active use of `JSESSIONID` is required for some flows
- wire it into requests if needed
- document when session-only auth is sufficient vs when cookie/session id matters

### 7. Reduce reverse-engineering risk
Current state:
- several assumptions are documented and mostly working
- backend contract is still partially inferred

Needed:
- capture additional traffic for edge cases
- refine models where assumptions are still provisional
- document known unknowns clearly
- add failure logging notes when behavior changes

### 8. Promote from repo CLI to first-class OpenClaw integration
Current state:
- integration is a repo + CLI + skill workflow
- not yet a first-class plugin/provider

Needed:
- stabilize critical flows first
- define clean provider/plugin surface
- promote once read/write behavior is trustworthy enough

## Recommended priority order
1. proper subtask completion helper
2. sync response decoding and reconciliation
3. confirm task completion semantics
4. confirm pause/resume semantics
5. label detach helper
6. finish auth/session wiring
7. plugin/provider promotion

## Definition of done for the next milestone
A strong next milestone would include:
- first-class subtask completion command
- label detach command
- documented and verified task completion semantics
- documented and verified pomodoro pause/resume semantics
- clearer post-write reconciliation from backend responses
