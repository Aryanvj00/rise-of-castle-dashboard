// One-off run: `npm run test` (or `npm run test -- other-file.json`)
// Claims every available reward for all enabled accounts in login.json.
import { isEnabled, loadAccounts, log } from './claim.js';
import { ACCOUNTS_FILE } from './store.js';
import { startRun } from './runner.js';

const file = process.argv[2] ?? ACCOUNTS_FILE;
const all = await loadAccounts(file).catch((err: Error) => {
  console.error(`Could not read accounts from ${file}: ${err.message}`);
  console.error('Create it like login.example.json: [{ "id": "RX6BBA53", "pswd": "..." }]');
  process.exit(1);
});
const accounts = all.filter(isEnabled);
if (accounts.length < all.length) log(`Skipping ${all.length - accounts.length} disabled account(s)`);

const run = await startRun(accounts, 'cli').done;
process.exitCode = run.error || run.results.some((r) => !r.ok) ? 1 : 0;
