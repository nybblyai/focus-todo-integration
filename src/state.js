function upsertById(map, items = []) {
  for (const item of items) {
    if (!item?.id) continue;
    map.set(item.id, item);
  }
}

function materializeCurrent(itemsMap) {
  return [...itemsMap.values()].filter((item) => item && item.state !== -1 && item.isDeleted !== true);
}

function sortTasks(tasks = []) {
  return [...tasks].sort((a, b) => {
    const orderA = Number(a.order || 0);
    const orderB = Number(b.order || 0);
    if (orderA !== orderB) return orderA - orderB;
    const createdA = Number(a.creationDate || 0);
    const createdB = Number(b.creationDate || 0);
    return createdA - createdB;
  });
}

function dayBounds(now = new Date()) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  const tomorrow = new Date(start);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const weekEnd = new Date(start);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
  return {
    start: start.getTime(),
    tomorrow: tomorrow.getTime(),
    weekEnd: weekEnd.getTime(),
  };
}

function isActiveTask(task) {
  return task && task.state === 0 && !task.isFinished && task.isDeleted !== true;
}

function taskDeadline(task) {
  return Number(task?.deadline || 0);
}

function splitTags(tags) {
  return String(tags || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

export function reconstructCurrentState(deltas = []) {
  const projects = new Map();
  const tasks = new Map();
  const subtasks = new Map();
  const pomodoros = new Map();
  const schedules = new Map();

  for (const delta of deltas) {
    upsertById(projects, delta.projects);
    upsertById(tasks, delta.tasks);
    upsertById(subtasks, delta.subtasks);
    upsertById(pomodoros, delta.pomodoros);
    upsertById(schedules, delta.schedules);
  }

  const currentProjects = materializeCurrent(projects);
  const currentTasks = sortTasks(materializeCurrent(tasks));
  const currentSubtasks = materializeCurrent(subtasks)
    .filter((item) => currentTasks.some((task) => task.id === item.taskId))
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const currentPomodoros = materializeCurrent(pomodoros);
  const currentSchedules = materializeCurrent(schedules);

  return {
    projects: currentProjects,
    tasks: currentTasks,
    subtasks: currentSubtasks,
    pomodoros: currentPomodoros,
    schedules: currentSchedules,
  };
}

export function filterTodayTasks(tasks = [], { now = new Date(), includeOverdue = true } = {}) {
  const bounds = dayBounds(now);
  const lowerBound = includeOverdue ? 1 : bounds.start;
  return tasks.filter((task) => isActiveTask(task) && taskDeadline(task) >= lowerBound && taskDeadline(task) < bounds.tomorrow);
}

export function filterTomorrowTasks(tasks = [], { now = new Date() } = {}) {
  const bounds = dayBounds(now);
  return tasks.filter((task) => isActiveTask(task) && taskDeadline(task) >= bounds.tomorrow && taskDeadline(task) < bounds.weekEnd - 6 * 24 * 60 * 60 * 1000);
}

export function filterThisWeekTasks(tasks = [], { now = new Date(), includeOverdue = true } = {}) {
  const bounds = dayBounds(now);
  const lowerBound = includeOverdue ? 1 : bounds.start;
  return tasks.filter((task) => isActiveTask(task) && taskDeadline(task) >= lowerBound && taskDeadline(task) < bounds.weekEnd);
}

export function filterPlannedTasks(tasks = [], { now = new Date() } = {}) {
  const bounds = dayBounds(now);
  return tasks.filter((task) => isActiveTask(task) && taskDeadline(task) >= bounds.weekEnd);
}

export function filterCompletedTasks(tasks = []) {
  return sortTasks(tasks.filter((task) => task && (task.isFinished || task.state === 1) && task.isDeleted !== true));
}

export function filterTasksByProject(tasks = [], projectId) {
  if (!projectId) return [];
  return sortTasks(tasks.filter((task) => task?.projectId === projectId && task.isDeleted !== true));
}

export function filterTasksByLabel(tasks = [], labelId) {
  if (!labelId) return [];
  return sortTasks(tasks.filter((task) => splitTags(task.tags).includes(labelId) && task.isDeleted !== true));
}

export function summarizeTasks(tasks = [], { projects = [], labels = [], subtasks = [] } = {}) {
  const projectMap = new Map(projects.map((item) => [item.id, item]));
  const labelMap = new Map(labels.map((item) => [item.id, item]));
  const subtasksByTaskId = new Map();

  for (const subtask of subtasks) {
    if (!subtask?.taskId) continue;
    if (!subtasksByTaskId.has(subtask.taskId)) subtasksByTaskId.set(subtask.taskId, []);
    subtasksByTaskId.get(subtask.taskId).push(subtask);
  }

  return tasks.map((task) => ({
    id: task.id,
    name: task.name,
    deadline: task.deadline,
    projectId: task.projectId,
    projectName: projectMap.get(task.projectId)?.name ?? null,
    labels: splitTags(task.tags).map((id) => ({ id, name: labelMap.get(id)?.name ?? null })),
    subtaskCount: (subtasksByTaskId.get(task.id) || []).length,
    completedSubtaskCount: (subtasksByTaskId.get(task.id) || []).filter((item) => item.isFinished).length,
    priority: task.priority ?? 0,
    estimatePomoNum: task.estimatePomoNum ?? 0,
    actualPomoNum: task.actualPomoNum ?? 0,
    remark: task.remark || '',
  }));
}
