#!/usr/bin/env node
import { FocusTodoClient } from './client.js';
import { buildTask } from './models.js';

function parseJsonArg(value, name) {
  if (!value) throw new Error(`Missing ${name}`);
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`Invalid JSON for ${name}`);
  }
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      out._.push(token);
      continue;
    }
    const key = token.slice(2);
    const value = argv[i + 1];
    if (!value || value.startsWith('--')) {
      out[key] = true;
    } else {
      out[key] = value;
      i += 1;
    }
  }
  return out;
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function createClient() {
  return new FocusTodoClient({
    session: {
      acct: process.env.FOCUS_TODO_ACCT,
      name: process.env.FOCUS_TODO_NAME,
      pid: process.env.FOCUS_TODO_PID,
      uid: process.env.FOCUS_TODO_UID,
      jsessionid: process.env.FOCUS_TODO_JSESSIONID,
    },
    clientId: process.env.FOCUS_TODO_CLIENT_ID,
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];
  const client = createClient();

  switch (command) {
    case 'probe': {
      const result = await client.probeServers();
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'login': {
      const account = args.account || requiredEnv('FOCUS_TODO_ACCOUNT');
      const password = args.password || requiredEnv('FOCUS_TODO_PASSWORD');
      const result = await client.login({ account, password });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'read-all': {
      const result = await client.readAll({
        initialTimestamp: args.timestamp ? Number(args.timestamp) : 1,
      });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'read-current': {
      const timestamps = (args.timestamps || args.timestamp || '1')
        .split(',')
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isFinite(value));
      const result = await client.readCurrentState({ timestamps });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'today': {
      const timestamps = (args.timestamps || args.timestamp || '1')
        .split(',')
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isFinite(value));
      const result = await client.getTodaySnapshot({
        timestamps,
        includeOverdue: args.includeOverdue !== 'false',
      });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'summary': {
      const rawTimestamps = args.timestamps || args.timestamp;
      const timestamps = rawTimestamps
        ? rawTimestamps
            .split(',')
            .map((value) => Number(value.trim()))
            .filter((value) => Number.isFinite(value))
        : undefined;
      const result = await client.getTaskSummary({
        view: args.view || 'today',
        timestamps,
        includeOverdue: args.includeOverdue !== 'false',
        projectId: args.projectId,
        labelId: args.labelId,
      });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'create-project': {
      const project = await client.createProject({
        name: args.name || args._[1],
        color: args.color,
        order: Number(args.order || 0),
      });
      console.log(JSON.stringify(project, null, 2));
      return;
    }

    case 'create-label': {
      const label = await client.createLabel({
        name: args.name || args._[1],
        color: args.color,
        order: Number(args.order || 0),
      });
      console.log(JSON.stringify(label, null, 2));
      return;
    }

    case 'create-task': {
      const task = buildTask({
        name: args.name || args._[1],
        projectId: args.projectId,
        deadline: args.deadline ? Number(args.deadline) : 0,
        estimatePomoNum: args.estimate ? Number(args.estimate) : 0,
        pomodoroInterval: args.interval ? Number(args.interval) : 1500,
        tags: args.tags || '',
      });
      const result = await client.createTask(task);
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'update-task': {
      const task = parseJsonArg(args.task, 'task');
      const fields = parseJsonArg(args.fields, 'fields');
      const result = await client.updateTaskFields(task, fields);
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'mark-done': {
      const task = parseJsonArg(args.task, 'task');
      const result = await client.markTaskDone(task);
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'attach-labels': {
      const task = parseJsonArg(args.task, 'task');
      const labelIds = (args.labels || '').split(',').map((s) => s.trim()).filter(Boolean);
      const result = await client.attachLabels(task, labelIds);
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'create-subtask': {
      const task = parseJsonArg(args.task, 'task');
      const subtask = { name: args.name || args._[1] };
      const result = await client.createSubtask({ task, subtask });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'start-pomodoro': {
      const result = await client.startPomodoro({
        focusEndDate: args.focusEndDate ? Number(args.focusEndDate) : undefined,
      });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'pause-pomodoro': {
      const result = await client.pausePomodoro();
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'resume-pomodoro': {
      const result = await client.resumePomodoro({
        focusEndDate: args.focusEndDate ? Number(args.focusEndDate) : undefined,
      });
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case 'stop-pomodoro': {
      const result = await client.stopPomodoro();
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    default:
      console.log([
        'Focus To-Do CLI',
        'Commands:',
        '  probe',
        '  login --account <email> --password <password>',
        '  read-all [--timestamp <ms>]',
        '  read-current [--timestamps <ms1,ms2,...>]',
        '  today [--timestamps <ms1,ms2,...>] [--includeOverdue true|false]',
        '  summary --view <today|tomorrow|this-week|planned|completed|tasks|project|label> [--timestamps <ms1,ms2,...>] [--projectId <id>] [--labelId <id>] [--includeOverdue true|false]',
        '  # timestamps are optional once checkpoints have been learned',
        '  create-project --name <name> [--color <hex>] [--order <n>]',
        '  create-label --name <name> [--color <hex>] [--order <n>]',
        '  create-task --name <name> [--projectId <id>] [--deadline <ms>] [--estimate <n>] [--interval <seconds>] [--tags <csv>]',
        '  create-subtask --task <json> --name <name>',
        '  update-task --task <json> --fields <json>',
        '  attach-labels --task <json> --labels <id1,id2>',
        '  mark-done --task <json>',
        '  start-pomodoro [--focusEndDate <ms>]',
        '  pause-pomodoro',
        '  resume-pomodoro [--focusEndDate <ms>]',
        '  stop-pomodoro',
      ].join('\n'));
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
