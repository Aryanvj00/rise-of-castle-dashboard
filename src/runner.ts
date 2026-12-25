import { randomUUID } from 'node:crypto';
import { Store, type RunRecord } from './store.js';
import { claimAll, isEnabled, log, type Account, type AccountResult } from './claim.js';

export class ClaimInProgressError extends Error {
  constructor() {
    super('A claim run is already in progress');
  }
}

const retryMinutes = Number(process.env.RETRY_MINUTES ?? 30);
const retryMax = Number(process.env.RETRY_MAX ?? 8);
const needsRetry = (r: AccountResult) =>
  r.pending || (!r.ok && !/Login failed|user does not exist/i.test(r.error ?? ''));

// A runner, its browser, live results and retry timer belong to one profile only.
export class Runner {
  current: RunRecord | null = null;
  retry: { at: string; ids: string[]; attempt: number; max: number } | null = null;
  private timer?: NodeJS.Timeout;
  constructor(
    readonly store: Store,
    private perform = claimAll,
  ) {}

  schedule(ids: string[], attempt: number, delay = retryMinutes) {
    clearTimeout(this.timer);
    this.retry = null;
    if (!ids.length || attempt > retryMax) return;
    this.retry = { at: new Date(Date.now() + delay * 60000).toISOString(), ids, attempt, max: retryMax };
    this.timer = setTimeout(() => this.scheduled(ids, attempt), delay * 60000);
    this.timer.unref();
  }

  async scheduled(ids?: string[], attempt = 1) {
    try {
      const accounts = (await this.store.readAccounts()).filter(
        (a) => isEnabled(a) && (!ids || ids.includes(a.id)),
      );
      if (!accounts.length) return this.schedule([], attempt);
      if (this.current)
        return this.schedule(
          accounts.map((a) => a.id),
          attempt,
          5,
        );
      const trigger = ids ? 'retry ' + attempt + '/' + retryMax : 'cron';
      const result = await this.start(accounts, trigger).done;
      this.schedule(
        result.error ? result.accountIds : result.results.filter(needsRetry).map((r) => r.id),
        attempt + 1,
      );
    } catch {
      log('Could not run scheduled claims for a profile');
    }
  }

  start(accounts: Account[], trigger: string) {
    if (this.current) throw new ClaimInProgressError();
    const run: RunRecord = {
      id: randomUUID(),
      trigger,
      startedAt: new Date().toISOString(),
      total: accounts.length,
      accountIds: accounts.map((a) => a.id),
      results: [],
    };
    this.current = run;
    const done = (async () => {
      try {
        await this.perform(accounts, async (result) => {
          run.results.push(result);
          await this.store.recordResult(result).catch(() => log('Could not save claim result'));
        });
      } catch {
        run.error = 'Could not complete the claim. Check the browser installation and server connection.';
        log('Claim worker failed');
      }
      run.finishedAt = new Date().toISOString();
      await this.store.recordRun(run).catch(() => log('Could not save claim history'));
      if (trigger === 'manual') {
        const others = (this.retry?.ids ?? []).filter((id) => !run.accountIds.includes(id));
        const pending = run.results.filter(needsRetry).map((r) => r.id);
        const ids = [...new Set([...others, ...pending])];
        if (ids.join() !== (this.retry?.ids ?? []).join()) this.schedule(ids, this.retry?.attempt ?? 1);
      }
      this.current = null;
      return run;
    })();
    return { run, done };
  }
}
