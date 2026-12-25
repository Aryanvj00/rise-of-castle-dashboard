import { profiles, register, type Profile } from './users.js';
import { pool, checkKey } from './database.js';
import { Access } from './access.js';
import { adminPanel } from './admin.js';
import { createServer, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Cron } from 'croner';
import { isEnabled, log, type Account } from './claim.js';
import { Runner, ClaimInProgressError } from './runner.js';
import { Store } from './store.js';
import { applyFields, HttpError, readBody, publicRun, publicAccounts } from './http.js';

const port = Number(process.env.PORT ?? 7900);
const host = process.env.HOST ?? '127.0.0.1';
const schedule = process.env.CRON_SCHEDULE ?? '45 0 * * *';
const timezone = process.env.CRON_TIMEZONE ?? 'Etc/GMT+2';
const assets: Record<string, string> = {
  '/': 'text/html',
  '/index.html': 'text/html',
  '/style.css': 'text/css',
  '/app.js': 'text/javascript',
  '/support.js': 'text/javascript',
  '/rewards.js': 'text/javascript',
  '/atlas.js': 'text/javascript',
  '/math.js': 'text/javascript',
  '/research.js': 'text/javascript',
  '/research-data.js': 'text/javascript',
  '/roster.json': 'application/json',
  '/hills.svg': 'image/svg+xml',
  '/castle.svg': 'image/svg+xml',
};

function send(res: ServerResponse, code: number, data: unknown) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// No profile or path supplied by a client is ever used to choose a store.
export function createApp(factory = (owner: Profile) => new Runner(new Store(owner))) {
  const access = new Access();
  const runners = new Map<string, Runner>();
  function runnerFor(user: Profile) {
    if (!runners.has(user.id)) runners.set(user.id, factory(user));
    return runners.get(user.id)!;
  }
  async function daily() {
    for (const owner of await profiles()) await runnerFor(owner).scheduled();
  }
  const job =
    schedule === 'off'
      ? undefined
      : new Cron(schedule, { timezone, protect: true, catch: () => log('Scheduled job interrupted') }, daily);

  const server = createServer(async (req, res) => {
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'no-referrer');
    res.setHeader(
      'content-security-policy',
      "default-src 'self'; img-src 'self' https://rocmeta.com; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    try {
      res.setHeader('x-frame-options', 'DENY');
      res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=()');
      const proto = String(req.headers['x-forwarded-proto'] || '')
        .split(',')
        .at(-1)
        ?.trim();
      if (proto && proto !== 'https') throw new HttpError(403, 'Use HTTPS.');
      if (proto === 'https') res.setHeader('strict-transport-security', 'max-age=31536000');
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      const method = req.method;
      if (method === 'GET' && Object.hasOwn(assets, path)) {
        const file = new URL('../public' + (path === '/' ? '/index.html' : path), import.meta.url);
        const body = await readFile(file);
        if (
          (path === '/' || path === '/index.html') &&
          !String(req.headers['sec-purpose'] || req.headers.purpose).includes('prefetch')
        )
          await pool.query('SELECT ledger.visit()');
        res.writeHead(200, { 'content-type': assets[path] + '; charset=utf-8' });
        return res.end(body);
      }
      if (method === 'GET' && path === '/health') {
        await pool.query('SELECT 1');
        return send(res, 200, { ok: true });
      }
      if (req.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'Request refused.');
      if (
        (method === 'POST' || method === 'PUT') &&
        !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')
      )
        throw new HttpError(415, 'Expected JSON.');
      if (method === 'POST' && path === '/api/session')
        return send(res, 200, await access.login(req, res, proto === 'https'));
      const logout = method === 'DELETE' && path === '/api/session';
      const user = await access.authenticate(req, res, proto === 'https', logout);
      if (logout) return send(res, 200, { ok: true });
      const canAddUser = user.admin;
      if (path === '/manage' || path === '/manage/create') {
        if (!user.admin) throw new HttpError(403, 'Admin access required.');
        if (method !== 'POST') throw new HttpError(405, 'Use the Admin tab.');
        if (path === '/manage') {
          const html = await adminPanel(user);
          res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
          return res.end(html);
        }
        const body = await readBody(req);
        if (
          typeof body.name !== 'string' ||
          typeof body.digest !== 'string' ||
          Object.keys(body).length !== 2
        )
          throw new HttpError(400, 'Invalid profile.');
        await register(user, body.name, body.digest);
        return send(res, 201, { ok: true });
      }
      const runner = runnerFor(user),
        store = runner.store;
      if (method === 'GET') {
        if (path === '/api/me') return send(res, 200, { name: user.name, canAddUser });
        if (path === '/api/accounts') return send(res, 200, await publicAccounts(store));
        if (path === '/api/history') return send(res, 200, (await store.readHistory()).runs.map(publicRun));
        if (path === '/api/plan') return send(res, 200, await store.readPlan());
        if (path === '/api/status')
          return send(res, 200, {
            running: runner.current ? publicRun(runner.current) : null,
            retry: runner.retry,
            cron: job ? { schedule, timezone, nextRun: job.nextRun()?.toISOString() ?? null } : null,
          });
      }
      if (method === 'PUT' && path === '/api/plan') {
        const { revision, data } = await readBody(req);
        if (
          typeof revision !== 'number' ||
          !Number.isSafeInteger(revision) ||
          !data ||
          typeof data !== 'object' ||
          Array.isArray(data)
        )
          throw new HttpError(400, 'Invalid planner data.');
        const next = await store.updatePlan({ revision, data: data as Record<string, unknown> });
        if (next === null)
          throw new HttpError(409, 'Another tab saved changes. Reload to get the latest plan.');
        return send(res, 200, { revision: next });
      }
      if (method === 'POST' && path === '/api/accounts') {
        const body = await readBody(req);
        const id = typeof body.id === 'string' ? body.id.trim().toUpperCase() : '';
        if (!/^[A-Z0-9]{4,24}$/.test(id))
          throw new HttpError(400, 'Use 4–24 letters or numbers for the player ID.');
        if (!body.pswd || typeof body.pswd !== 'string') throw new HttpError(400, 'Password is required.');
        await store.updateAccounts((accounts) => {
          if (accounts.some((a) => a.id === id))
            throw new HttpError(409, 'This player is already in your account list.');
          const account: Account = { id, pswd: '' };
          applyFields(account, body);
          accounts.push(account);
        });
        return send(res, 201, { id });
      }
      const single = path.match(/^\/api\/accounts\/([a-zA-Z0-9]{4,24})(\/claim)?$/);
      if (single && !single[2] && (method === 'PUT' || method === 'DELETE')) {
        const id = single[1];
        const body = method === 'PUT' ? await readBody(req) : {};
        await store.updateAccounts((accounts) => {
          const i = accounts.findIndex((a) => a.id === id);
          if (i < 0) throw new HttpError(404, 'Player not found.');
          if (method === 'PUT') applyFields(accounts[i], body);
          else {
            if (runner.current?.accountIds.includes(id))
              throw new HttpError(409, 'Wait for the claim to finish.');
            accounts.splice(i, 1);
          }
        });
        if (method === 'DELETE') {
          await store.forgetAccount(id);
          if (runner.retry?.ids.includes(id))
            runner.schedule(
              runner.retry.ids.filter((x) => x !== id),
              runner.retry.attempt,
            );
        }
        return send(res, 200, { id });
      }
      if (method === 'POST' && (path === '/api/claim' || single?.[2])) {
        const requested = single ? [single[1]] : (await readBody(req)).ids;
        const accounts = await store.readAccounts();
        if (
          requested !== undefined &&
          (!Array.isArray(requested) ||
            !requested.length ||
            requested.some((id) => typeof id !== 'string' || !accounts.some((a) => a.id === id)))
        )
          throw new HttpError(404, 'No matching player in your profile.');
        const selected = Array.isArray(requested)
          ? accounts.filter((a) => requested.includes(a.id))
          : accounts.filter(isEnabled);
        if (!selected.length) throw new HttpError(400, 'No enabled accounts.');
        const { run, done } = runner.start(selected, 'manual');
        return url.searchParams.has('wait')
          ? send(res, 200, publicRun(await done))
          : send(res, 202, publicRun(run));
      }
      send(res, 404, { error: 'Not found' });
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message });
      if (e instanceof ClaimInProgressError) return send(res, 409, { error: e.message });
      log('Request failed. Check service and database health.');
      send(res, 500, { error: 'Could not complete the request.' });
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.on('close', () => {
    job?.stop();
    for (const runner of runners.values()) runner.schedule([], 1);
  });
  return { server, daily };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await checkKey();
  } catch {
    console.error('Cannot verify database credentials.');
    process.exit(1);
  }
  createApp().server.listen(port, host, () => log('Castle dashboard at http://' + host + ':' + port));
}
