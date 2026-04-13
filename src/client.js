import { randomUUID } from 'node:crypto';
import {
  buildLabel,
  buildProject,
  buildSubtask,
  buildSyncPayload,
  buildTask,
  encodeBase64,
  mergeTaskTags,
  nowMs,
  toFormBody,
} from './models.js';
import {
  filterCompletedTasks,
  filterPlannedTasks,
  filterTasksByLabel,
  filterTasksByProject,
  filterThisWeekTasks,
  filterTodayTasks,
  filterTomorrowTasks,
  reconstructCurrentState,
  summarizeTasks,
} from './state.js';
import {
  getReconstructionTimestamps,
  loadCheckpoints,
  mergeCheckpointTimestamp,
  saveCheckpoints,
} from './checkpoints.js';

function parseMaybeJson(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const DEFAULT_BASE_URL = 'https://app.hk1.focustodo.net';
const DEFAULT_CLIENT = 'chrome';

export class FocusTodoClient {
  constructor({
    baseUrl = DEFAULT_BASE_URL,
    client = DEFAULT_CLIENT,
    fetchImpl = globalThis.fetch,
    session = {},
    clientId,
    checkpointPath,
  } = {}) {
    if (!fetchImpl) throw new Error('A fetch implementation is required');
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.client = client;
    this.fetch = fetchImpl;
    this.clientId = clientId ?? `${client}-${randomUUID().toUpperCase()}`;
    this.session = {
      acct: session.acct,
      name: session.name,
      pid: session.pid,
      uid: session.uid,
      jsessionid: session.jsessionid,
    };
    this.checkpointPath = checkpointPath;
  }

  async loadCheckpointState() {
    return loadCheckpoints(this.checkpointPath);
  }

  async saveCheckpointState(state) {
    await saveCheckpoints(state, this.checkpointPath);
  }

  async rememberTimestamp(timestamp) {
    const state = await this.loadCheckpointState();
    const next = mergeCheckpointTimestamp(state, Number(timestamp));
    await this.saveCheckpointState(next);
    return next;
  }

  async getAutoTimestamps() {
    const state = await this.loadCheckpointState();
    return getReconstructionTimestamps(state);
  }

  setSession(next) {
    this.session = { ...this.session, ...next };
  }

  async probeServers() {
    const [access, property] = await Promise.all([
      this.request('GET', '/v65/access'),
      this.request('GET', `/v60/property?client=${encodeURIComponent(this.client)}`),
    ]);
    return { access, property };
  }

  async login({ account, password }) {
    const response = await this.request('POST', '/v63/user/login', {
      form: {
        account,
        password,
        client: this.client,
      },
    });

    this.setSession({
      acct: encodeBase64(account),
      name: this.session.name,
    });

    return response;
  }

  async sync({ projects = [], tasks = [], subtasks = [], pomodoros = [], schedules = [], timestamp } = {}) {
    this.assertSession();
    const payload = buildSyncPayload({
      timestamp: timestamp ?? nowMs(),
      clientId: this.clientId,
      client: this.client,
      projects,
      tasks,
      subtasks,
      pomodoros,
      schedules,
      acct: this.session.acct,
      name: this.session.name,
      pid: this.session.pid,
      uid: this.session.uid,
    });

    return this.request('POST', '/v64/sync', { form: payload });
  }

  async readDelta({ timestamp } = {}) {
    if (timestamp == null) throw new Error('timestamp is required for readDelta');
    return this.sync({ timestamp, projects: [], tasks: [], subtasks: [], pomodoros: [], schedules: [] });
  }

  async readAll({ initialTimestamp = 1 } = {}) {
    const response = await this.readDelta({ timestamp: initialTimestamp });
    const data = response.data ?? {};
    const timestamp = data.timestamp ?? initialTimestamp;
    await this.rememberTimestamp(timestamp);
    return {
      response,
      timestamp,
      projects: data.projects ?? [],
      tasks: data.tasks ?? [],
      subtasks: data.subtasks ?? [],
      pomodoros: data.pomodoros ?? [],
      schedules: data.schedules ?? [],
    };
  }

  async readCurrentState({ timestamps } = {}) {
    const effectiveTimestamps = timestamps?.length ? timestamps : await this.getAutoTimestamps();
    const deltas = [];
    for (const timestamp of effectiveTimestamps) {
      const snapshot = await this.readAll({ initialTimestamp: timestamp });
      deltas.push(snapshot);
    }

    const current = reconstructCurrentState(deltas);
    return {
      timestamps: effectiveTimestamps,
      deltas,
      ...current,
    };
  }

  async getTodaySnapshot({ timestamps, includeOverdue = true } = {}) {
    const current = await this.readCurrentState({ timestamps });
    const tasks = filterTodayTasks(current.tasks, { includeOverdue });
    return {
      ...current,
      tasks,
      subtasks: current.subtasks.filter((subtask) => tasks.some((task) => task.id === subtask.taskId)),
    };
  }

  async getTaskSummary({ view = 'today', timestamps, includeOverdue = true, projectId, labelId } = {}) {
    const current = await this.readCurrentState({ timestamps });
    const labels = current.projects.filter((item) => item.type === 3000);
    let tasks;

    switch (view) {
      case 'today':
        tasks = filterTodayTasks(current.tasks, { includeOverdue });
        break;
      case 'tomorrow':
        tasks = filterTomorrowTasks(current.tasks);
        break;
      case 'this-week':
        tasks = filterThisWeekTasks(current.tasks, { includeOverdue });
        break;
      case 'planned':
        tasks = filterPlannedTasks(current.tasks);
        break;
      case 'completed':
        tasks = filterCompletedTasks(current.tasks);
        break;
      case 'project':
        tasks = filterTasksByProject(current.tasks, projectId);
        break;
      case 'label':
        tasks = filterTasksByLabel(current.tasks, labelId);
        break;
      case 'tasks':
      default:
        tasks = current.tasks;
        break;
    }

    const relevantSubtasks = current.subtasks.filter((subtask) => tasks.some((task) => task.id === subtask.taskId));
    return {
      view,
      timestamps,
      count: tasks.length,
      tasks: summarizeTasks(tasks, {
        projects: current.projects,
        labels,
        subtasks: relevantSubtasks,
      }),
    };
  }

  async createProject(input) {
    const project = buildProject(input);
    await this.sync({ projects: [project] });
    return project;
  }

  async createLabel(input) {
    const label = buildLabel(input);
    await this.sync({ projects: [label] });
    return label;
  }

  async createTask(input) {
    const task = buildTask(input);
    await this.sync({ tasks: [task] });
    return task;
  }

  async createSubtask({ task, subtask }) {
    const nextTask = { ...task, hasSubtask: true };
    const nextSubtask = buildSubtask({ ...subtask, taskId: task.id });
    await this.sync({ tasks: [nextTask], subtasks: [nextSubtask] });
    return { task: nextTask, subtask: nextSubtask };
  }

  async updateTaskFields(task, fields) {
    const nextTask = { ...task, ...fields };
    await this.sync({ tasks: [nextTask] });
    return nextTask;
  }

  async attachLabels(task, labelIds = []) {
    const tags = mergeTaskTags(task.tags, ...labelIds);
    return this.updateTaskFields(task, { tags });
  }

  async markTaskDone(task, finishedDate = nowMs()) {
    return this.updateTaskFields(task, {
      isFinished: true,
      finishedDate,
      state: 1,
    });
  }

  async pausePomodoro({ acct } = {}) {
    return this.stopPomodoro({ acct });
  }

  async resumePomodoro({ focusEndDate, acct } = {}) {
    return this.startPomodoro({ focusEndDate, acct });
  }

  async startPomodoro({ focusEndDate, acct } = {}) {
    const account = acct ?? this.session.acct;
    if (!account) throw new Error('acct is required to start a pomodoro');
    const end = focusEndDate ?? nowMs() + 25 * 60 * 1000;
    const form = { acct: account, focusEndDate: end };
    const v61 = await this.request('POST', 'https://app.hk1.focustodo.net/v61/user', { form });
    const v63 = await this.request('POST', 'https://app.hk1.focustodo.net/v63/user', { form });
    return { focusEndDate: end, v61, v63 };
  }

  async stopPomodoro({ acct } = {}) {
    const account = acct ?? this.session.acct;
    if (!account) throw new Error('acct is required to stop a pomodoro');
    const end = nowMs();
    const form = { acct: account, focusEndDate: end };
    const v61 = await this.request('POST', 'https://app.hk1.focustodo.net/v61/user', { form });
    const v63 = await this.request('POST', 'https://app.hk1.focustodo.net/v63/user', { form });
    return { focusEndDate: end, v61, v63 };
  }

  assertSession() {
    for (const key of ['acct', 'pid', 'uid']) {
      if (!this.session[key]) throw new Error(`Missing session field: ${key}`);
    }
  }

  async request(method, path, { form, headers } = {}) {
    const url = path.startsWith('http') ? path : `${this.baseUrl}${path}`;
    const finalHeaders = {
      Accept: '*/*',
      ...headers,
    };

    const init = {
      method,
      headers: finalHeaders,
    };

    if (form) {
      init.headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8';
      init.body = toFormBody(form);
    }

    const response = await this.fetch(url, init);
    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      url,
      headers: Object.fromEntries(response.headers.entries()),
      text,
      data: parseMaybeJson(text),
    };
  }
}

export { buildProject, buildLabel, buildTask, buildSubtask };
