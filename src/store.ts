// File-backed storage: accounts live in login.json, claim history in data/history.json.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { loadAccounts, type Account, type AccountResult } from './claim.js';

export const ACCOUNTS_FILE = process.env.ACCOUNTS_FILE ?? './login.json';
export const HISTORY_FILE = process.env.HISTORY_FILE ?? './data/history.json';
const MAX_RUNS = 30;

export interface RunRecord {
  id: string;
  trigger: string;
  startedAt: string;
  finishedAt?: string;
  total: number;
  accountIds: string[];
  results: AccountResult[];
  error?: string;
}

interface History {
  runs: RunRecord[]; // newest first
  last: Record<string, AccountResult>; // latest result per account id
}

// Serialize all read-modify-write operations so concurrent requests can't clobber each other.
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const p = queue.then(fn);
  queue = p.catch(() => {});
  return p;
}

const isMissing = (err: unknown) => (err as NodeJS.ErrnoException)?.code === 'ENOENT';

async function writeJson(file: string, value: unknown) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
}

// ---- accounts ----

export async function readAccounts(): Promise<Account[]> {
  try {
    return await loadAccounts(ACCOUNTS_FILE);
  } catch (err) {
    if (isMissing(err)) return [];
    throw err;
  }
}

/** Applies `change` to the account list and saves it. */
export function updateAccounts<T>(change: (accounts: Account[]) => T): Promise<T> {
  return exclusive(async () => {
    const accounts = await readAccounts();
    const result = change(accounts);
    await writeJson(ACCOUNTS_FILE, accounts);
    return result;
  });
}

// ---- history ----

export async function readHistory(): Promise<History> {
  try {
    const h = JSON.parse(await readFile(HISTORY_FILE, 'utf8')) as Partial<History>;
    return { runs: h.runs ?? [], last: h.last ?? {} };
  } catch (err) {
    if (isMissing(err)) return { runs: [], last: {} };
    throw err;
  }
}

function updateHistory(change: (h: History) => void): Promise<void> {
  return exclusive(async () => {
    const h = await readHistory();
    change(h);
    await writeJson(HISTORY_FILE, h);
  });
}

export const recordResult = (r: AccountResult) =>
  updateHistory((h) => {
    h.last[r.id] = r;
  });

export const recordRun = (run: RunRecord) =>
  updateHistory((h) => {
    h.runs = [run, ...h.runs.filter((x) => x.id !== run.id)].slice(0, MAX_RUNS);
  });

export const forgetAccount = (id: string) =>
  updateHistory((h) => {
    delete h.last[id];
  });
