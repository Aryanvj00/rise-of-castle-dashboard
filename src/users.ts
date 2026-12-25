import { randomUUID } from 'node:crypto';
import { fingerprint, verifier, nameIndex, seal, unseal, pool } from './database.js';
import { HttpError } from './http.js';
export type Profile = { id: string };
export type Member = Profile & { name: string; admin: boolean };
export async function identify(key: string): Promise<Member | null> {
  if (!key || key.length > 256) return null;
  const {
    rows: [row],
  } = await pool.query('SELECT id,display_name,is_admin FROM ledger.login($1)', [verifier(fingerprint(key))]);
  return row
    ? { id: row.id, name: unseal<string>(row.id, 'name', row.display_name), admin: row.is_admin }
    : null;
}
export async function profiles(): Promise<Profile[]> {
  return (await pool.query('SELECT id FROM ledger.members WHERE enabled')).rows;
}
export async function role(id: string): Promise<boolean | undefined> {
  const { rows } = await pool.query('SELECT is_admin FROM ledger.members WHERE id=$1 AND enabled', [id]);
  return rows[0]?.is_admin;
}
export async function register(actor: Member, name: string, digest: string) {
  if (!actor.admin) throw new HttpError(403, 'Admin access required.');
  name = name.trim().normalize('NFC');
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._'-]{0,39}$/u.test(name) || !/^[a-f0-9]{64}$/.test(digest))
    throw new HttpError(400, 'Enter a valid display name and key.');
  const id = randomUUID();
  try {
    await pool.query('SELECT ledger.add_member($1,$2,$3,$4,$5)', [
      actor.id,
      id,
      verifier(Buffer.from(digest, 'hex')),
      nameIndex(name),
      seal(id, 'name', name),
    ]);
  } catch (e) {
    if ((e as { code?: string }).code === '23505')
      throw new HttpError(409, 'That profile name or key is already in use.');
    throw e;
  }
}
export async function overview(actor: Member) {
  if (!actor.admin) throw new HttpError(403, 'Admin access required.');
  const { rows } = await pool.query('SELECT id,display_name,is_admin,signins FROM ledger.directory($1)', [
    actor.id,
  ]);
  const {
    rows: [traffic],
  } = await pool.query(
    "SELECT coalesce(sum(views),0) AS total,coalesce(sum(views) FILTER(WHERE day=(now() AT TIME ZONE 'UTC')::date),0) AS today,min(day) AS since FROM ledger.traffic",
  );
  return {
    total: Number(traffic.total),
    today: Number(traffic.today),
    users: rows.map((r) => ({
      name: unseal<string>(r.id, 'name', r.display_name),
      admin: r.is_admin,
      visits: Number(r.signins),
    })),
  };
}
