import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_DIR = path.resolve(process.cwd(), '.focus-todo');
const DEFAULT_PATH = path.join(DEFAULT_DIR, 'checkpoints.json');

async function ensureDir(filePath) {
  await mkdir(path.dirname(filePath), { recursive: true });
}

export async function loadCheckpoints(filePath = DEFAULT_PATH) {
  try {
    const raw = await readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {
      baselineTimestamp: 1,
      recentTimestamps: [],
      lastSyncTimestamp: null,
      updatedAt: null,
    };
  }
}

export async function saveCheckpoints(data, filePath = DEFAULT_PATH) {
  await ensureDir(filePath);
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export function mergeCheckpointTimestamp(state, timestamp) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return state;

  const recent = [timestamp, ...(state.recentTimestamps || [])]
    .filter((value, index, arr) => Number.isFinite(value) && value > 0 && arr.indexOf(value) === index)
    .sort((a, b) => b - a)
    .slice(0, 5);

  return {
    ...state,
    recentTimestamps: recent,
    lastSyncTimestamp: Math.max(Number(state.lastSyncTimestamp || 0), timestamp),
    updatedAt: new Date().toISOString(),
  };
}

export function getReconstructionTimestamps(state) {
  const baseline = Number(state?.baselineTimestamp || 1);
  const recent = (state?.recentTimestamps || []).filter((value) => Number.isFinite(value) && value > 0);
  return [baseline, ...recent].filter((value, index, arr) => arr.indexOf(value) === index);
}

export { DEFAULT_PATH as DEFAULT_CHECKPOINT_PATH };
