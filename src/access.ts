import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fingerprint } from './database.js';
import { HttpError, readBody } from './http.js';
import { identify, role, type Member } from './users.js';

type Session = { member: Member; idle: number; end: number };
const idle = 15 * 60_000;
const hash = (value: string) => fingerprint(value).toString('hex');
// The tab can remember a selector, but only the matching HttpOnly cookie authenticates it.
function cookieName(selector: string, secure: boolean) {
  return (secure ? '__Host-' : '') + 'ledger-' + selector;
}
function cookie(res: ServerResponse, selector: string, secret: string, secure: boolean) {
  res.setHeader(
    'Set-Cookie',
    cookieName(selector, secure) +
      '=' +
      secret +
      '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
      (secret ? '28800' : '0') +
      (secure ? '; Secure' : ''),
  );
}
export class Access {
  private sessions = new Map<string, Session>();
  private counts = new Map<string, number>();
  private until = 0;
  private limit(bucket: string, max: number) {
    if (Date.now() >= this.until) {
      this.until = Date.now() + 60000;
      this.counts.clear();
      for (const [k, v] of this.sessions) if (Math.min(v.idle, v.end) <= Date.now()) this.sessions.delete(k);
    }
    const n = (this.counts.get(bucket) ?? 0) + 1;
    if (n > max) throw new HttpError(429, 'Too many requests. Try again in a minute.');
    this.counts.set(bucket, n);
  }
  async login(req: IncomingMessage, res: ServerResponse, secure: boolean) {
    this.limit('logins', 120);
    const addr = req.socket.remoteAddress || '';
    const source =
      addr === '127.0.0.1'
        ? String(req.headers['x-forwarded-for'] || addr)
            .split(',')
            .at(-1)!
            .trim()
        : addr;
    this.limit('source/' + hash(source), 12);
    const { key } = await readBody(req);
    const member = typeof key === 'string' ? await identify(key.trim()) : null;
    if (!member) throw new HttpError(401, 'Enter a valid API key.');
    const selector = randomBytes(16).toString('hex');
    const token = randomBytes(32).toString('base64url');
    if (this.sessions.size >= 4096) this.sessions.delete(this.sessions.keys().next().value!);
    cookie(res, selector, token, secure);
    this.sessions.set(hash(selector + token), {
      member,
      idle: Date.now() + idle,
      end: Date.now() + 8 * 3600000,
    });
    return { selector, name: member.name, canAddUser: member.admin };
  }
  async authenticate(req: IncomingMessage, res: ServerResponse, secure: boolean, logout: boolean) {
    const selector = req.headers['x-ledger-session'];
    if (typeof selector !== 'string' || !/^[a-f0-9]{32}$/.test(selector))
      throw new HttpError(401, 'Sign in to continue.');
    const prefix = cookieName(selector, secure) + '=';
    const secret = (req.headers.cookie || '')
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix))
      ?.slice(prefix.length);
    const id = secret ? hash(selector + secret) : '';
    const session = this.sessions.get(id);
    if (logout || !session || Date.now() >= Math.min(session.idle, session.end))
      cookie(res, selector, '', secure);
    if (!session || Date.now() >= Math.min(session.idle, session.end)) {
      this.sessions.delete(id);
      throw new HttpError(401, 'Sign in to continue.');
    }
    if (logout) {
      this.sessions.delete(id);
      return session.member;
    }
    this.limit('user/' + session.member.id, 360);
    const admin = await role(session.member.id);
    if (admin === undefined || admin !== session.member.admin || !this.sessions.has(id)) {
      this.sessions.delete(id);
      throw new HttpError(401, 'Sign in to continue.');
    }
    if (req.url?.startsWith('/manage')) this.limit('manage/' + session.member.id, 30);
    if (req.headers['x-ledger-poll'] !== '1') session.idle = Date.now() + idle;
    return session.member;
  }
}
