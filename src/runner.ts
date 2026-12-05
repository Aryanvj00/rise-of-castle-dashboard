// Runs claims one batch at a time and records the results to history.
import { randomUUID } from 'node:crypto';
import { claimAll, formatResult, log, type Account } from './claim.js';
import { recordResult, recordRun, type RunRecord } from './store.js';

export class ClaimInProgressError extends Error {
  constructor() {
    super('A claim run is already in progress');
  }
}

let current: RunRecord | null = null;
export const currentRun = () => current;

/**
 * Starts claiming for `accounts` in the background. Only one run at a time.
 * Returns the live run record (results fill in as accounts finish) and a promise for completion.
 */
export function startRun(accounts: Account[], trigger: string): { run: RunRecord; done: Promise<RunRecord> } {
  if (current) throw new ClaimInProgressError();
  const run: RunRecord = {
    id: randomUUID(),
    trigger,
    startedAt: new Date().toISOString(),
    total: accounts.length,
    accountIds: accounts.map((a) => a.id),
    results: [],
  };
  current = run;
  log(`${trigger}: claiming for ${accounts.length} account(s)`);

  const done = claimAll(accounts, async (r) => {
    run.results.push(r);
    log(`${trigger}: ${formatResult(r)}`);
    await recordResult(r).catch((err) => log(`could not save result: ${err}`));
  })
    .catch((err) => {
      run.error = err instanceof Error ? err.message : String(err);
      log(`${trigger}: run failed: ${run.error}`);
    })
    .then(async () => {
      run.finishedAt = new Date().toISOString();
      current = null;
      await recordRun(run).catch((err) => log(`could not save run: ${err}`));
      log(`${trigger}: done, ${run.results.filter((r) => r.ok).length}/${run.total} succeeded`);
      return run;
    });

  return { run, done };
}
