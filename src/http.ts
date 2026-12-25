import type { IncomingMessage } from 'node:http';
import type { Store, RunRecord } from './store.js';
import { isEnabled, type Account, type AccountResult } from './claim.js';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 160_000) throw new HttpError(413, 'Request body too large');
  }
  if (!body.trim()) return {};
  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {}
  throw new HttpError(400, 'Body must be a JSON object');
}

/** Never send passwords to the browser. */
export async function publicAccounts(store: Store) {
  const [accounts, history] = await Promise.all([store.readAccounts(), store.readHistory()]);
  return accounts.map((a) => ({
    id: a.id,
    label: a.label ?? '',
    enabled: isEnabled(a),
    country: a.country ?? '',
    last: history.last[a.id] ? publicResult(history.last[a.id]) : null,
  }));
}

export function applyFields(account: Account, body: Record<string, unknown>) {
  if (body.pswd !== undefined && body.pswd !== '') {
    if (typeof body.pswd !== 'string' || body.pswd.length > 100) throw new HttpError(400, 'Invalid password');
    account.pswd = body.pswd;
  }
  if (body.label !== undefined) {
    if (typeof body.label !== 'string' || body.label.length > 60)
      throw new HttpError(400, 'Label must be ≤ 60 characters');
    if (body.label.trim()) account.label = body.label.trim();
    else delete account.label;
  }
  if (body.enabled !== undefined) {
    if (typeof body.enabled !== 'boolean') throw new HttpError(400, '"enabled" must be true or false');
    if (body.enabled) delete account.enabled;
    else account.enabled = false;
  }
}

function publicResult(r: AccountResult) {
  const { id, ok, at, nickname, calendar, pending, browse, balance } = r;
  return {
    id,
    ok,
    at,
    nickname,
    calendar,
    pending,
    browse,
    balance,
    calendarDay: r.calendarDay ? { claimed: r.calendarDay.claimed, total: r.calendarDay.total } : undefined,
    claimedTasks: (r.claimedTasks ?? []).map(({ task, points }) => ({ task, points })),
    error: r.error ? 'Claim failed. Check the account and try again.' : undefined,
  };
}
export function publicRun(run: RunRecord) {
  const { id, trigger, startedAt, finishedAt, total, accountIds } = run;
  return {
    id,
    trigger,
    startedAt,
    finishedAt,
    total,
    accountIds,
    results: (run.results ?? []).map(publicResult),
    error: run.error ? 'The claim could not be completed.' : undefined,
  };
}
