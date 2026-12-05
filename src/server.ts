// Long-running service: web dashboard + REST API + daily cron job.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import { Cron } from 'croner';
import { isEnabled, log, type Account, type AccountResult } from './claim.js';
import { ClaimInProgressError, currentRun, startRun } from './runner.js';
import { forgetAccount, readAccounts, readHistory, updateAccounts } from './store.js';

const PORT = Number(process.env.PORT ?? 7900);
const HOST = process.env.HOST ?? '127.0.0.1';
const API_KEY = process.env.API_KEY;
// Default: 00:45 daily in UTC-2. Points tasks reset at 00:00 UTC-2, but the calendar reward opens a bit
// later (seen between 00:15 and 00:37), so run after that; pending accounts are retried anyway. "off" disables it.
const CRON_SCHEDULE = process.env.CRON_SCHEDULE ?? '45 0 * * *';
const CRON_TIMEZONE = process.env.CRON_TIMEZONE ?? 'Etc/GMT+2';
const UI_FILE = new URL('../public/index.html', import.meta.url);

const ID_PATTERN = /^[A-Za-z0-9]{4,24}$/;

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

// ---- cron + automatic retries ----
// The calendar reward can open a little later than the cron time, and the network can hiccup.
// Accounts that come back pending (or failed for a non-login reason) are retried every
// RETRY_MINUTES, up to RETRY_MAX times.
const RETRY_MINUTES = Number(process.env.RETRY_MINUTES ?? 30);
const RETRY_MAX = Number(process.env.RETRY_MAX ?? 8);
let retry: { at: string; ids: string[]; attempt: number; timer: NodeJS.Timeout } | null = null;

const needsRetry = (r: AccountResult) =>
  r.pending || (!r.ok && !/Login failed|user does not exist/i.test(r.error ?? ''));

function scheduleRetry(ids: string[], attempt: number, delayMinutes = RETRY_MINUTES) {
  if (retry) clearTimeout(retry.timer);
  retry = null;
  if (ids.length === 0) return;
  if (attempt > RETRY_MAX) {
    log(`retry: giving up on ${ids.join(', ')} after ${RETRY_MAX} retries`);
    return;
  }
  const at = new Date(Date.now() + delayMinutes * 60_000);
  const timer = setTimeout(() => runScheduled(`retry ${attempt}/${RETRY_MAX}`, ids, attempt), at.getTime() - Date.now());
  retry = { at: at.toISOString(), ids, attempt, timer };
  log(`retry ${attempt}/${RETRY_MAX} for ${ids.join(', ')} at ${retry.at}`);
}

async function runScheduled(trigger: string, ids: string[] | null, attempt: number) {
  try {
    const all = (await readAccounts()).filter(isEnabled);
    const accounts = ids ? all.filter((a) => ids.includes(a.id)) : all;
    if (accounts.length === 0) return scheduleRetry([], attempt);
    const run = await startRun(accounts, trigger).done;
    scheduleRetry(run.results.filter(needsRetry).map((r) => r.id), attempt + 1);
  } catch (err) {
    if (err instanceof ClaimInProgressError) {
      // A manual run is going on; try again shortly with the same set.
      return scheduleRetry(ids ?? (await readAccounts()).filter(isEnabled).map((a) => a.id), attempt, 5);
    }
    log(`${trigger}: failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}

const job =
  CRON_SCHEDULE === 'off'
    ? undefined
    : new Cron(CRON_SCHEDULE, { timezone: CRON_TIMEZONE, protect: true }, () => runScheduled('cron', null, 1));

// ---- helpers ----
function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

function authorized(req: IncomingMessage): boolean {
  if (!API_KEY) return true;
  const given = Buffer.from(String(req.headers['x-api-key'] ?? ''));
  const expected = Buffer.from(API_KEY);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 64_000) throw new HttpError(413, 'Request body too large');
  }
  if (!body.trim()) return {};
  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {}
  throw new HttpError(400, 'Body must be a JSON object');
}

/** Never send passwords to the browser. */
async function publicAccounts() {
  const [accounts, history] = await Promise.all([readAccounts(), readHistory()]);
  return accounts.map((a) => ({
    id: a.id,
    label: a.label ?? '',
    enabled: isEnabled(a),
    country: a.country ?? '',
    last: history.last[a.id] ?? null,
  }));
}

function applyFields(account: Account, body: Record<string, unknown>) {
  if (body.pswd !== undefined && body.pswd !== '') {
    if (typeof body.pswd !== 'string' || body.pswd.length > 100) throw new HttpError(400, 'Invalid password');
    account.pswd = body.pswd;
  }
  if (body.label !== undefined) {
    if (typeof body.label !== 'string' || body.label.length > 60) throw new HttpError(400, 'Label must be ≤ 60 characters');
    if (body.label.trim()) account.label = body.label.trim();
    else delete account.label;
  }
  if (body.enabled !== undefined) {
    if (typeof body.enabled !== 'boolean') throw new HttpError(400, '"enabled" must be true or false');
    if (body.enabled) delete account.enabled;
    else account.enabled = false;
  }
}

async function startClaim(ids: string[] | undefined, trigger: string, wait: boolean) {
  const all = await readAccounts();
  const accounts = ids ? all.filter((a) => ids.includes(a.id)) : all.filter(isEnabled);
  if (accounts.length === 0) throw new HttpError(400, ids ? 'No matching accounts' : 'No enabled accounts');
  const { run, done } = startRun(accounts, trigger);
  // Fold this run's outcome into the pending retry list (drop accounts it fixed, add ones still pending).
  const settled = done.then((r) => {
    const ranIds = new Set(r.accountIds);
    const stillPending = r.results.filter(needsRetry).map((x) => x.id);
    const others = (retry?.ids ?? []).filter((id) => !ranIds.has(id));
    const ids = [...new Set([...others, ...stillPending])];
    if (ids.join() !== (retry?.ids ?? []).join()) scheduleRetry(ids, retry?.attempt ?? 1);
    return r;
  });
  return wait ? await settled : run;
}

// ---- routes ----
type Handler = (req: IncomingMessage, params: string[], url: URL) => Promise<[number, unknown]>;
const routes: [string, RegExp, Handler][] = [
  [
    'GET',
    /^\/api\/status$/,
    async () => [
      200,
      {
        running: currentRun(),
        retry: retry ? { at: retry.at, ids: retry.ids, attempt: retry.attempt, max: RETRY_MAX } : null,
        cron: job
          ? { schedule: CRON_SCHEDULE, timezone: CRON_TIMEZONE, nextRun: job.nextRun()?.toISOString() ?? null }
          : null,
      },
    ],
  ],
  ['GET', /^\/api\/accounts$/, async () => [200, await publicAccounts()]],
  [
    'POST',
    /^\/api\/accounts$/,
    async (req) => {
      const body = await readBody(req);
      const id = typeof body.id === 'string' ? body.id.trim().toUpperCase() : '';
      if (!ID_PATTERN.test(id)) throw new HttpError(400, 'Player ID must be 4–24 letters/numbers');
      if (typeof body.pswd !== 'string' || !body.pswd) throw new HttpError(400, 'Password is required');
      await updateAccounts((accounts) => {
        if (accounts.some((a) => a.id === id)) throw new HttpError(409, `${id} already exists`);
        const account: Account = { id, pswd: '' };
        applyFields(account, body);
        accounts.push(account);
      });
      return [201, { id }];
    },
  ],
  [
    'PUT',
    /^\/api\/accounts\/([^/]+)$/,
    async (req, [id]) => {
      const body = await readBody(req);
      await updateAccounts((accounts) => {
        const account = accounts.find((a) => a.id === id);
        if (!account) throw new HttpError(404, `${id} not found`);
        applyFields(account, body);
      });
      return [200, { id }];
    },
  ],
  [
    'DELETE',
    /^\/api\/accounts\/([^/]+)$/,
    async (_req, [id]) => {
      await updateAccounts((accounts) => {
        const i = accounts.findIndex((a) => a.id === id);
        if (i < 0) throw new HttpError(404, `${id} not found`);
        accounts.splice(i, 1);
      });
      await forgetAccount(id);
      return [200, { id }];
    },
  ],
  // Claim all enabled accounts (or body {"ids": [...]}). Add ?wait=1 to block until finished.
  [
    'POST',
    /^\/api\/claim$/,
    async (req, _p, url) => {
      const body = await readBody(req);
      const ids = Array.isArray(body.ids) ? body.ids.map(String) : undefined;
      const wait = url.searchParams.has('wait');
      return [wait ? 200 : 202, await startClaim(ids, 'manual', wait)];
    },
  ],
  [
    'POST',
    /^\/api\/accounts\/([^/]+)\/claim$/,
    async (_req, [id], url) => {
      const wait = url.searchParams.has('wait');
      return [wait ? 200 : 202, await startClaim([id], 'manual', wait)];
    },
  ],
  ['GET', /^\/api\/history$/, async () => [200, (await readHistory()).runs]],
];

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(await readFile(UI_FILE));
    }
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true });

    for (const [method, pattern, handler] of routes) {
      const match = url.pathname.match(pattern);
      if (!match || req.method !== method) continue;
      if (!authorized(req)) return send(res, 401, { error: 'Missing or wrong API key' });
      const [status, body] = await handler(req, match.slice(1).map(decodeURIComponent), url);
      return send(res, status, body);
    }
    send(res, 404, { error: 'Not found' });
  } catch (err) {
    if (err instanceof HttpError) return send(res, err.status, { error: err.message });
    if (err instanceof ClaimInProgressError) return send(res, 409, { error: err.message });
    log(`API error: ${err instanceof Error ? err.stack : String(err)}`);
    send(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, HOST, () => {
  log(`Dashboard: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (!API_KEY && HOST !== '127.0.0.1' && HOST !== 'localhost') {
    log('WARNING: reachable from outside without API_KEY — anyone who can reach it can manage accounts');
  }
  log(job ? `Cron "${CRON_SCHEDULE}" (${CRON_TIMEZONE}), next run: ${job.nextRun()?.toISOString()}` : 'Cron disabled');
});
