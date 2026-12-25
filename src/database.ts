import pg, { type PoolClient } from 'pg';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, hkdfSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const host = process.env.PGHOST || '/var/run/postgresql';
if (!host.startsWith('/')) throw new Error('PostgreSQL requires a local socket.');
export const pool = new pg.Pool({
  host,
  database: process.env.PGDATABASE || 'castleledger',
  user: 'castleledger',
  max: 8,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 4000,
  statement_timeout: 8000,
  lock_timeout: 4000,
  allowExitOnIdle: true,
  application_name: 'castle-ledger',
});
pool.on('error', () => console.error('Database connection interrupted.'));
const dir = process.env.CREDENTIALS_DIRECTORY;
if (!dir) throw new Error('Missing service credentials.');
const master = readFileSync(join(dir, 'ledger.key'));
if (master.length !== 32) throw new Error('Invalid service credentials.');
const derive = (purpose: string) => Buffer.from(hkdfSync('sha256', master, 'castle-ledger/v1', purpose, 32));
const dataKey = derive('data'),
  authKey = derive('authentication'),
  namesKey = derive('name lookup');
master.fill(0);
export const fingerprint = (key: string) => createHash('sha256').update(key).digest();
export const verifier = (digest: Buffer) => createHmac('sha256', authKey).update(digest).digest();
export const nameIndex = (name: string) =>
  createHmac('sha256', namesKey).update(name.normalize('NFKC').toLowerCase()).digest();

export function seal(owner: string, kind: string, value: unknown) {
  const nonce = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', dataKey, nonce);
  cipher.setAAD(Buffer.from('v1/' + owner + '/' + kind));
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), nonce, cipher.getAuthTag(), body]);
}
export function unseal<T>(owner: string, kind: string, value: Buffer): T {
  if (value.length < 29 || value[0] !== 1) throw new Error('Invalid record');
  const decipher = createDecipheriv('aes-256-gcm', dataKey, value.subarray(1, 13));
  decipher.setAAD(Buffer.from('v1/' + owner + '/' + kind));
  decipher.setAuthTag(value.subarray(13, 29));
  return JSON.parse(Buffer.concat([decipher.update(value.subarray(29)), decipher.final()]).toString('utf8'));
}

export async function transaction<T>(action: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  let discard = false;
  try {
    await c.query('BEGIN');
    const result = await action(c);
    await c.query('COMMIT');
    return result;
  } catch (e) {
    try {
      await c.query('ROLLBACK');
    } catch {
      discard = true;
    }
    throw e;
  } finally {
    c.release(discard);
  }
}

export type Kind = 'accounts' | 'history' | 'plan';
export async function scope(c: PoolClient, id: string) {
  await c.query("SELECT set_config('ledger.member',$1,true)", [id]);
}
export async function writeDoc(c: PoolClient, id: string, kind: Kind, value: unknown) {
  await c.query(
    'INSERT INTO ledger.documents(member_id,kind,payload) VALUES ($1,$2,$3) ON CONFLICT(member_id,kind) DO UPDATE SET payload=excluded.payload',
    [id, kind, seal(id, kind, value)],
  );
}
export async function readDoc<T>(c: PoolClient, id: string, kind: Kind, empty: T): Promise<T> {
  const result = await c.query('SELECT payload FROM ledger.documents WHERE member_id=$1 AND kind=$2', [
    id,
    kind,
  ]);
  return result.rows.length ? unseal<T>(id, kind, result.rows[0].payload) : empty;
}

export async function checkKey() {
  const { rows } = await pool.query('SELECT proof FROM ledger.validation WHERE singleton');
  if (unseal('system', 'startup', rows[0]?.proof) !== true) throw new Error('Key mismatch');
}
