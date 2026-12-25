// Manual runs use the caller's private profile. Read the key from stdin, never argv.
import { identify } from './users.js';
import { Store } from './store.js';
import { Runner } from './runner.js';
import { isEnabled } from './claim.js';
import { pool } from './database.js';
async function run() {
  let key = '';
  for await (const chunk of process.stdin) {
    key += chunk;
    if (key.length > 258) throw new Error();
  }
  const owner = await identify(key.trim());
  if (!owner) throw new Error();
  const store = new Store(owner);
  const accounts = (await store.readAccounts()).filter(isEnabled);
  if (!accounts.length) return;
  const r = await new Runner(store).start(accounts, 'cli').done;
  console.log('Completed', r.results.filter((x) => x.ok).length, 'of', accounts.length);
  if (r.error || r.results.some((x) => !x.ok)) process.exitCode = 1;
}
run()
  .catch(() => {
    console.error('Could not complete the claim.');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
