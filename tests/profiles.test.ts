import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { AccountResult } from '../src/claim.js';

test(
  'the existing account and new profiles are isolated end to end',
  { skip: process.env.PGDATABASE !== 'castleledger_test' },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'roc-users-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const key = randomBytes(32).toString('hex');
    process.env.CRON_SCHEDULE = 'off';
    const accounts = join(dir, 'login.json'),
      history = join(dir, 'data/history.json');
    const old = randomBytes(32).toString('hex');
    const digest = (k: string) => createHash('sha256').update(k).digest('hex');
    await mkdir(join(dir, 'data/keys'), { recursive: true });
    await writeFile(join(dir, '.env'), 'API_KEY=' + key);
    await writeFile(
      join(dir, 'data/keys', digest(old) + '.json'),
      JSON.stringify({ name: 'Existing', id: randomUUID() }),
    );
    await writeFile(
      accounts,
      JSON.stringify([
        { id: 'SAME', pswd: 'secret-A', label: 'Original' },
        { id: 'ONLYA', pswd: 'other', enabled: false },
      ]),
    );
    await writeFile(history, JSON.stringify({ runs: [{ id: 'Legacy history' }], last: {} }));
    const { migrate } = await import('../src/migrate.js');
    const { pool, checkKey, seal, unseal } = await import('../src/database.js');
    t.after(() => pool.end());
    assert.deepEqual(await migrate(dir, 'Owner'), { users: 2, accounts: 2, plans: 0, runs: 1 });
    await checkKey();
    await assert.rejects(migrate(dir, 'Owner'));
    assert.equal((await pool.query('SELECT * FROM ledger.documents')).rows.length, 0);
    const sealed = seal('same', 'plan', { a: 1 });
    assert.throws(() => unseal('other', 'plan', sealed));
    assert.throws(() => unseal('same', 'accounts', sealed));
    sealed[sealed.length - 1] ^= 1;
    assert.throws(() => unseal('same', 'plan', sealed));
    const { createApp } = await import('../src/server.js');
    const { Runner } = await import('../src/runner.js');
    const { Store } = await import('../src/store.js');
    const { register, identify } = await import('../src/users.js');
    const actor = (await identify(key))!;
    assert.equal((await identify(old))?.name, 'Existing');
    let release: () => void = () => {};
    let hold = false;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const app = createApp(
      (owner) =>
        new Runner(new Store(owner), async (list, onResult) => {
          if (hold && owner.id === actor.id) await gate;
          const results: AccountResult[] = [];
          for (const account of list) {
            const result: AccountResult = {
              id: account.id,
              ok: true,
              at: new Date().toISOString(),
              nickname: account.label,
              pending: owner.id === actor.id,
              claimedTasks: [],
            };
            results.push(result);
            await onResult?.(result);
          }
          return results;
        }),
    );
    app.server.listen(0, '127.0.0.1');
    await once(app.server, 'listening');
    t.after(() => {
      release();
      app.server.close();
    });
    const url = 'http://127.0.0.1:' + (app.server.address() as AddressInfo).port;
    const sessions = new Map<string, { cookie: string; selector: string }>();
    async function call(k: string, path: string, method = 'GET', body?: unknown, status = 200) {
      if (k && !sessions.has(k)) {
        const login = await fetch(url + '/api/session', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ key: k }),
        });
        const out = (await login.json()) as any;
        if (login.ok) {
          const header = login.headers.get('set-cookie')!;
          assert.match(header, /HttpOnly; SameSite=Strict/);
          assert.ok(!('token' in out));
          sessions.set(k, { selector: out.selector, cookie: header.split(';')[0] });
          assert.equal(
            (await fetch(url + '/api/me', { headers: { 'x-ledger-session': out.selector } })).status,
            401,
          );
        } else assert.equal(login.status, 401);
      }
      const res = await fetch(url + path, {
        method,
        headers: {
          'x-ledger-session': sessions.get(k)?.selector || '',
          cookie: sessions.get(k)?.cookie || '',
          'content-type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      assert.equal(res.status, status, method + ' ' + path);
      const out = res.headers.get('content-type')?.includes('text/html')
        ? await res.text()
        : ((await res.json()) as any);
      assert.doesNotMatch(JSON.stringify(out), /secret-A|secret-B|pswd/);
      return out;
    }
    const secureLogin = await fetch(url + '/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-proto': 'https' },
      body: JSON.stringify({ key: old }),
    });
    const secureCookie = secureLogin.headers.get('set-cookie')!;
    assert.match(secureCookie, /^__Host-ledger-.*; Secure$/);
    const secureHeaders = {
      'x-ledger-session': ((await secureLogin.json()) as any).selector,
      'x-forwarded-proto': 'https',
      cookie: secureCookie.split(';')[0],
    };
    assert.equal((await fetch(url + '/api/me', { headers: secureHeaders })).status, 200);
    const revoked = await fetch(url + '/api/session', { method: 'DELETE', headers: secureHeaders });
    assert.match(revoked.headers.get('set-cookie')!, /Max-Age=0/);
    assert.equal((await fetch(url + '/api/me', { headers: secureHeaders })).status, 401);
    for (const path of [
      '/api/me',
      '/api/plan',
      '/api/status',
      '/api/history',
      '/api/accounts',
      '/login.json',
      '/.env',
    ])
      await call('', path, 'GET', undefined, 401);
    await call('wrong', '/api/claim', 'POST', {}, 401);
    await call(key, '/.env', 'GET', undefined, 404);
    assert.deepEqual(await call(key, '/api/me'), { name: 'Owner', canAddUser: true });
    assert.equal((await call(key, '/api/history'))[0].id, 'Legacy history');
    await call('', '/api/signup', 'POST', { name: 'anonymous' }, 401);
    await call('', '/api/users', 'POST', { name: 'bad' }, 401);
    await call(key, '/api/users', 'POST', { name: 'anything' }, 404);
    const b = randomBytes(32).toString('base64url');
    const data = { name: 'Test B', digest: digest(b) };
    await call(key, '/manage/create', 'POST', { ...data, admin: true }, 400);
    assert.deepEqual(await call(key, '/manage/create', 'POST', data, 201), { ok: true });
    await call(key, '/manage/create', 'POST', data, 409);
    await call(b, '/manage/create', 'POST', data, 403);
    await call(b, '/manage', 'POST', {}, 403);
    await call(key, '/api/users', 'GET', undefined, 404);
    await call(key, '/manage', 'GET', undefined, 405);
    await fetch(url + '/');
    const panel = await call(key, '/manage', 'POST', {});
    assert.match(panel, /Test B/);
    assert.match(panel, /Page views<\/dt><dd>1</);
    for (const secret of [key, b, digest(b), actor.id, 'ONLYA', 'Legacy history'])
      assert.ok(!panel.includes(secret));
    assert.deepEqual(await call(b, '/api/me'), { name: 'Test B', canAddUser: false });
    assert.notEqual(key, b);
    assert.equal((await identify(b))?.name, 'Test B');
    assert.deepEqual(await call(b, '/api/accounts?user=Owner'), []);
    assert.deepEqual(await call(b, '/api/history'), []);
    await assert.rejects(register(actor, 'Rebind', digest(key)));
    await assert.rejects(register(actor, 'Rebind', digest(b)));
    await assert.rejects(register(actor, 'owner', digest('one')));
    await assert.rejects(register((await identify(b))!, 'Denied', digest('two')));
    const shared = digest(randomBytes(32).toString('hex'));
    assert.equal(
      (await Promise.allSettled([register(actor, 'One', shared), register(actor, 'Two', shared)])).filter(
        (x) => x.status === 'fulfilled',
      ).length,
      1,
    );
    await call(
      b,
      '/api/accounts',
      'POST',
      { id: 'same', label: 'Mine', pswd: 'secret-B', owner: 'legacy' },
      201,
    );
    await call(b, '/api/accounts/ONLYA', 'PUT', { enabled: true }, 404);
    await call(b, '/api/accounts/ONLYA', 'DELETE', undefined, 404);
    await call(b, '/api/accounts/ONLYA/claim', 'POST', {}, 404);
    await call(b, '/api/claim', 'POST', { ids: ['SAME', 'ONLYA'] }, 404);
    await call(b, '/api/claim', 'POST', { ids: 'SAME' }, 404);
    assert.deepEqual(await call(b, '/api/history'), []);
    await call(b, '/api/accounts/SAME', 'PUT', { label: 'Other' });
    assert.equal((await call(key, '/api/accounts'))[0].label, 'Original');
    assert.equal((await call(b, '/api/accounts'))[0].label, 'Other');
    const privatePlan = {
      owned: ['thorvi'],
      medals: { wisdom: 120 },
      copies: { thorvi: 3 },
      research: { progress: { commemoration: [2, 3] }, courage: 450 },
    };
    await call(b, '/api/plan', 'PUT', { data: privatePlan, revision: 0 });
    await call(b, '/api/plan', 'PUT', { data: { owned: [] }, revision: 0 }, 409);
    assert.deepEqual((await call(key, '/api/plan')).data, {});
    assert.deepEqual((await call(b, '/api/plan')).data, privatePlan);
    hold = true;
    await call(key, '/api/claim', 'POST', {}, 202);
    assert.equal((await call(b, '/api/status')).running, null);
    assert.equal((await call(key, '/api/status')).running.total, 1);
    await call(key, '/api/claim', 'POST', {}, 409);
    const result = await call(b, '/api/claim?wait=1', 'POST', {});
    assert.equal(result.results[0].nickname, 'Other');
    hold = false;
    release();
    for (let i = 0; i < 50 && (await call(key, '/api/status')).running; i++)
      await new Promise((r) => setTimeout(r, 5));
    assert.deepEqual((await call(key, '/api/status')).retry.ids, ['SAME']);
    assert.equal((await call(b, '/api/status')).retry, null);
    await app.daily();
    for (const [k, label] of [
      [key, 'Original'],
      [b, 'Other'],
    ]) {
      const runs = await call(k, '/api/history');
      assert.equal(runs[0].trigger, 'cron');
      assert.deepEqual(runs[0].accountIds, ['SAME']);
      assert.equal(runs[0].results[0].nickname, label);
      assert.equal((await call(k, '/api/accounts'))[0].last.nickname, label);
    }
    await call(b, '/api/accounts/SAME', 'DELETE');
    assert.equal((await call(key, '/api/accounts')).length, 2);
    assert.deepEqual(await call(b, '/api/accounts'), []);
    if (process.env.TEST_BROWSER === 'yes') {
      const { chromium } = await import('playwright');
      const browser = await chromium.launch();
      try {
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        await page.route('**/*', (route) =>
          route
            .request()
            .url()
            .startsWith(url + '/')
            ? route.continue()
            : route.abort(),
        );
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.name));
        await page.goto(url);
        async function unlock(secret: string) {
          await page.locator('#login').click();
          await page.locator('#signin input').fill(secret);
          await page.locator('#signin button').click();
          await page.locator('#signin').waitFor({ state: 'hidden' });
        }
        await unlock(key);
        await page.locator('#admin-tab').waitFor();
        for (const tab of ['roster', 'exp', 'items', 'research', 'buildings']) {
          await page.locator('#subnav [data-tab="' + tab + '"]').click();
          for (const width of [1440, 1366, 1280, 1201, 1091, 1024, 390, 320]) {
            await page.setViewportSize({ width, height: 800 });
            const layout = await page.evaluate(() => {
              return {
                overflow: document.documentElement.scrollWidth > innerWidth,
                offset: Math.abs(document.querySelector('.brand')!.getBoundingClientRect().left-document.querySelector('#work h1')!.getBoundingClientRect().left),
              };
            });
            assert.ok(!layout.overflow, tab + ' horizontal overflow at ' + width);
            if (width >= 1024)
              assert.ok(layout.offset < 2, tab + ' heading offset at ' + width + ': ' + layout.offset);
          }
        }
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.reload();
        await page.locator('.district-grid').waitFor();
        assert.equal(await page.evaluate(() => document.cookie.includes('ledger-')), false);
        assert.ok(!(await page.evaluate((k) => JSON.stringify(sessionStorage).includes(k), key)));
        await page.locator('#admin-tab').click();
        await page.reload();
        await page.getByText('Test B', { exact: true }).waitFor();
        for (const width of [1280, 390, 320]) {
          await page.setViewportSize({ width, height: 800 });
          assert.ok(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            'overflow at ' + width,
          );
        }
        await page.locator('#add-user').click();
        await page.locator('#new-user input').fill('Browser profile');
        await page.locator('#new-user button').click();
        const generated = await page.locator('#issued').inputValue();
        assert.equal(generated.length, 43);
        await page.getByText('Done', { exact: true }).click();
        await page.getByText('Browser profile', { exact: true }).waitFor();
        await page.locator('#login').click();
        await page.locator('#cancel-logout').click();
        await page.getByText('Browser profile', { exact: true }).waitFor();
        await page.locator('#login').click();
        await page.locator('#confirm-logout').click();
        await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        assert.equal(await page.locator('#admin').textContent(), '');
        await page.reload();
        await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        assert.equal(await page.locator('#admin-tab').isVisible(), false);
        await unlock(generated);
        assert.equal(await page.locator('#admin-tab').isVisible(), false);
        await page.locator('[data-go="rewards"]').click();
        await page.locator('#rewards').waitFor();
        await page.reload();
        await page.locator('#rewards .reward-wrap').waitFor();
        assert.deepEqual(errors, []);
      } finally {
        await browser.close();
      }
    }
    await call(b, '/api/session', 'DELETE');
    await call(b, '/api/accounts', 'GET', undefined, 401);
    assert.equal(JSON.parse(await readFile(accounts, 'utf8'))[0].pswd, 'secret-A');
  },
);
