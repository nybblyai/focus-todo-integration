import { randomUUID } from 'node:crypto';

export function nowMs() {
  return Date.now();
}

export function makeId() {
  return randomUUID().toUpperCase();
}

export function encodeBase64(value) {
  return Buffer.from(String(value), 'utf8').toString('base64');
}

export function toFormBody(fields) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    body.set(key, String(value));
  }
  return body.toString();
}

export function buildProject({
  id = makeId(),
  creationDate = nowMs(),
  state = 0,
  name,
  order = 0,
  color = '62E0C5',
  isDefault = false,
  parentId = '',
  type = 1000,
} = {}) {
  return { id, creationDate, state, name, order, color, isDefault, parentId, type };
}

export function buildLabel(input = {}) {
  return buildProject({ ...input, type: 3000, color: input.color ?? 'FF7F55' });
}

export function buildTask({
  id = makeId(),
  creationDate = nowMs(),
  name,
  state = 0,
  estimatePomoNum = 0,
  actualPomoNum = 0,
  pomodoroInterval = 1500,
  projectId = 'id-task-tasks',
  deadline = 0,
  isFinished = false,
  finishedDate = 0,
  reminderDate = 0,
  rCycle = 0,
  rFirstDeadline = 0,
  rUnit = '',
  rValue = '',
  rId = '',
  remark = '',
  order = 0,
  hasSubtask = false,
  priority = 0,
  tags = '',
} = {}) {
  return {
    id,
    creationDate,
    name,
    state,
    estimatePomoNum,
    actualPomoNum,
    pomodoroInterval,
    projectId,
    deadline,
    isFinished,
    finishedDate,
    reminderDate,
    rCycle,
    rFirstDeadline,
    rUnit,
    rValue,
    rId,
    remark,
    order,
    hasSubtask,
    priority,
    tags,
  };
}

export function buildSubtask({
  id = makeId(),
  creationDate = nowMs(),
  name,
  state = 0,
  estimatedPomoNum = 0,
  taskId,
  isFinished = false,
  finishedDate = 0,
  order = 0,
} = {}) {
  return { id, creationDate, name, state, estimatedPomoNum, taskId, isFinished, finishedDate, order };
}

export function buildSyncPayload({
  timestamp = nowMs(),
  clientId,
  client = 'chrome',
  projects = [],
  tasks = [],
  subtasks = [],
  pomodoros = [],
  schedules = [],
  acct,
  name,
  pid,
  uid,
} = {}) {
  return {
    timestamp,
    clientId,
    client,
    projects: JSON.stringify(projects),
    tasks: JSON.stringify(tasks),
    subtasks: JSON.stringify(subtasks),
    pomodoros: JSON.stringify(pomodoros),
    schedules: JSON.stringify(schedules),
    acct,
    name,
    pid,
    uid,
  };
}

export function mergeTaskTags(existingTags, ...tagIds) {
  const set = new Set(
    String(existingTags || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  for (const id of tagIds.filter(Boolean)) set.add(id);
  return Array.from(set).join(',');
}
