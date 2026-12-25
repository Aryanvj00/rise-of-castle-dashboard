// Offline importer. Temporarily grant INSERT and SELECT on members only for this operation.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseEnv, isDeepStrictEqual } from 'node:util';
import { randomUUID } from 'node:crypto';
import {
  pool,
  transaction,
  scope,
  seal,
  unseal,
  verifier,
  fingerprint,
  nameIndex,
  readDoc,
  writeDoc,
  type Kind,
} from './database.js';
import { parseAccounts } from './claim.js';

async function load(file: string, fallback: unknown) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw e;
  }
}
async function entries(path: string) {
  try {
    return await readdir(path);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
}
export async function migrate(root: string, admin: string) {
  if (!admin?.trim() || !root) throw new Error('Missing import arguments.');
  const secret = (
    parseEnv(await readFile(join(root, '.env'), 'utf8')) as Record<string, string>
  ).API_KEY?.trim();
  if (!secret || secret.length > 256) throw new Error('Invalid source credential.');
  const src = join(root, 'data');
  const users = [
    { folder: 'legacy', id: String(randomUUID()), name: admin, hash: fingerprint(secret), admin: true },
  ];
  for (const file of await entries(join(src, 'keys'))) {
    if (!/^[a-f0-9]{64}\.json$/.test(file)) throw new Error('Unexpected key file');
    const { name, id } = await load(join(src, 'keys', file), null);
    if (typeof name !== 'string' || !name.trim() || typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id))
      throw new Error('Invalid profile');
    users.push({ folder: id, id, name, hash: Buffer.from(file.slice(0, 64), 'hex'), admin: false });
  }
  for (const folder of await entries(join(src, 'profiles')))
    if (!users.some((u) => u.folder === folder)) throw new Error('Unmapped profile');
  return transaction(async (c) => {
    if ((await c.query('SELECT id FROM ledger.members LIMIT 1')).rows.length) throw new Error('Not empty');
    await c.query('INSERT INTO ledger.validation VALUES(true,$1)', [seal('system', 'startup', true)]);
    let accounts = 0,
      plans = 0,
      runs = 0;
    for (const u of users) {
      const dir = join(src, 'profiles', u.folder);
      const list = await load(u.admin ? join(root, 'login.json') : join(dir, 'login.json'), []);
      const history = await load(u.admin ? join(src, 'history.json') : join(dir, 'history.json'), {
        runs: [],
        last: {},
      });
      const plan = await load(join(dir, 'planner.json'), { revision: 0, data: {} });
      parseAccounts(list, 'accounts');
      if (
        !Array.isArray(history.runs) ||
        !history.last ||
        !Number.isSafeInteger(plan.revision) ||
        !plan.data ||
        Array.isArray(plan.data)
      )
        throw new Error('Invalid data');
      const digest = verifier(u.hash);
      await c.query(
        'INSERT INTO ledger.members(id,verifier,name_index,display_name,is_admin) VALUES($1,$2,$3,$4,$5)',
        [u.id, digest, nameIndex(u.name), seal(u.id, 'name', u.name), u.admin],
      );
      const {
        rows: [member],
      } = await c.query('SELECT id,display_name,is_admin FROM ledger.members WHERE verifier=$1', [digest]);
      if (
        member.id !== u.id ||
        unseal(member.id, 'name', member.display_name) !== u.name ||
        member.is_admin !== u.admin
      )
        throw new Error('Identity mismatch');
      await scope(c, u.id);
      const docs: Record<Kind, unknown> = { accounts: list, history, plan };
      for (const kind of Object.keys(docs) as Kind[]) {
        await writeDoc(c, u.id, kind, docs[kind]);
        if (!isDeepStrictEqual(await readDoc(c, u.id, kind, null), docs[kind]))
          throw new Error('Document mismatch');
      }
      accounts += list.length;
      plans += Object.keys(plan.data).length ? 1 : 0;
      runs += history.runs.length;
    }
    return { users: users.length, accounts, plans, runs };
  });
}
if (process.argv[1]?.endsWith('/migrate.js') || process.argv[1]?.endsWith('/migrate.ts')) {
  migrate(process.argv[2], process.argv[3])
    .then((summary) => console.log('Verified import', summary))
    .catch((e) => {
      console.error('Import rolled back', e.code || 'validation error');
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
