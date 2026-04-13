import test from 'node:test';
import assert from 'node:assert/strict';
import { FocusTodoClient, buildTask, mergeTaskTags } from '../src/index.js';

function makeFetch(responseText = 'ok') {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      text: async () => responseText,
      headers: new Map(),
    };
  };
  return { fetchImpl, calls };
}

test('sync sends form-encoded arrays and session fields', async () => {
  const { fetchImpl, calls } = makeFetch();
  const client = new FocusTodoClient({
    fetchImpl,
    session: { acct: 'acct64', name: 'RGFuaWVs', pid: 'pid123', uid: 'uid123' },
    clientId: 'chrome-test',
  });

  await client.sync({ tasks: [buildTask({ name: 'Example Task' })] });

  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/v64\/sync$/);
  const body = calls[0].init.body;
  assert.match(body, /clientId=chrome-test/);
  assert.match(body, /acct=acct64/);
  assert.match(body, /tasks=%5B/);
});

test('createSubtask marks parent task as having subtasks', async () => {
  const { fetchImpl } = makeFetch();
  const client = new FocusTodoClient({
    fetchImpl,
    session: { acct: 'acct64', name: 'RGFuaWVs', pid: 'pid123', uid: 'uid123' },
  });

  const task = buildTask({ id: 'TASK1', name: 'Parent' });
  const result = await client.createSubtask({ task, subtask: { name: 'Child' } });

  assert.equal(result.task.hasSubtask, true);
  assert.equal(result.subtask.taskId, 'TASK1');
});

test('mergeTaskTags deduplicates ids', () => {
  assert.equal(mergeTaskTags('a,b', 'b', 'c'), 'a,b,c');
});

test('markTaskDone sets finished fields', async () => {
  const { fetchImpl } = makeFetch();
  const client = new FocusTodoClient({
    fetchImpl,
    session: { acct: 'acct64', name: 'RGFuaWVs', pid: 'pid123', uid: 'uid123' },
  });

  const task = buildTask({ id: 'TASK1', name: 'Parent' });
  const result = await client.markTaskDone(task, 123456789);

  assert.equal(result.isFinished, true);
  assert.equal(result.finishedDate, 123456789);
  assert.equal(result.state, 1);
});
