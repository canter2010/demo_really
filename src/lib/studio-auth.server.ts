import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';

const derive = promisify(scrypt);
const sessionCookie = 'really_studio_session';
const sessionSeconds = 60 * 60 * 24 * 7;
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const dummySalt = randomBytes(16);
const dummyHash = randomBytes(64);
let db: DatabaseSync | undefined;

function database() {
  if (!db) {
    const directory = (process.env.STUDIO_LOCAL_DATA_DIR ?? join(process.cwd(), '.studio-data'));
    mkdirSync(directory, { recursive: true });
    db = new DatabaseSync(join(directory, 'accounts.sqlite'));
    db.exec(`PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS studio_accounts (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
        phone TEXT, birthday TEXT, password TEXT, google_id TEXT UNIQUE
      );
      CREATE TABLE IF NOT EXISTS studio_sessions (
        token_hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES studio_accounts(id),
        expires INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS studio_owner (singleton INTEGER PRIMARY KEY CHECK(singleton = 1), account_id INTEGER NOT NULL REFERENCES studio_accounts(id));`);
  }
  return db;
}

export async function registerStudioAccount(data: { name: string; email: string; phone?: string; birthday?: string; password: string }) {
  const salt = randomBytes(16);
  const hash = (await derive(data.password, salt, 64)) as Buffer;
  const result = database().prepare(
    'INSERT INTO studio_accounts (name, email, phone, birthday, password) VALUES (?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING',
  ).run(data.name, data.email, data.phone ?? null, data.birthday ?? null, salt.toString('hex') + ':' + hash.toString('hex'));
  return result.changes ? Number(result.lastInsertRowid) : undefined;
}

export async function verifyStudioPassword(email: string, password: string) {
  const account = database().prepare('SELECT id, password FROM studio_accounts WHERE email = ?').get(email) as
    { id: number; password: string | null } | undefined;
  const [salt, hash] = account?.password?.split(':') ?? [];
  const derived = (await derive(password, salt ? Buffer.from(salt, 'hex') : dummySalt, 64)) as Buffer;
  return timingSafeEqual(derived, hash ? Buffer.from(hash, 'hex') : dummyHash) && account?.password
    ? account.id : undefined;
}

export function findOrCreateGoogleAccount(id: string, name: string, email: string) {
  const existing = database().prepare('SELECT id FROM studio_accounts WHERE google_id = ?').get(id);
  if (existing) return Number(existing.id);
  const result = database().prepare(
    'INSERT INTO studio_accounts (name, email, google_id) VALUES (?, ?, ?) ON CONFLICT DO NOTHING',
  ).run(name, email, id);
  if (result.changes) return Number(result.lastInsertRowid);
  const concurrent = database().prepare('SELECT id FROM studio_accounts WHERE google_id = ?').get(id);
  return concurrent ? Number(concurrent.id) : undefined;
}

export async function openStudioSession(account: number) {
  const token = randomBytes(32).toString('base64url');
  const store = await cookies();
  const old = store.get(sessionCookie)?.value;
  if (old) database().prepare('DELETE FROM studio_sessions WHERE token_hash = ?').run(digest(old));
  database().prepare('DELETE FROM studio_sessions WHERE expires <= ?').run(Date.now());
  database().prepare('INSERT INTO studio_sessions VALUES (?, ?, ?)').run(digest(token), account, Date.now() + sessionSeconds * 1000);
  store.set(sessionCookie, token, { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', maxAge: sessionSeconds });
}

export async function hasStudioSession() {
  const token = (await cookies()).get(sessionCookie)?.value;
  return !!token && !!database().prepare(
    'SELECT 1 FROM studio_sessions WHERE token_hash = ? AND expires > ?',
  ).get(digest(token), Date.now());
}

export async function closeStudioSession() {
  const store = await cookies();
  const token = store.get(sessionCookie)?.value;
  if (token) database().prepare('DELETE FROM studio_sessions WHERE token_hash = ?').run(digest(token));
  store.delete(sessionCookie);
}

const setupPath = () => join(process.env.STUDIO_LOCAL_DATA_DIR ?? join(process.cwd(), '.studio-data'), 'admin-setup.key');

async function sessionAccount() {
  const token = (await cookies()).get(sessionCookie)?.value;
  return token ? database().prepare('SELECT account_id FROM studio_sessions WHERE token_hash = ? AND expires > ?')
    .get(digest(token), Date.now()) : undefined;
}

export async function studioAccountId() {
  const session = await sessionAccount();
  return session ? Number(session.account_id) : undefined;
}

export function studioAccountByEmail(email: string) {
  const row = database().prepare('SELECT id FROM studio_accounts WHERE email = ?').get(email.trim().toLowerCase());
  return row ? Number(row.id) : undefined;
}

export async function isStudioAdmin() {
  const session = await sessionAccount();
  return !!session && !!database().prepare('SELECT 1 FROM studio_owner WHERE account_id = ?').get(Number(session.account_id));
}

export function studioSetupAvailable() {
  if (process.env.NODE_ENV !== 'development' || database().prepare('SELECT 1 FROM studio_owner').get()) return false;
  try {
    writeFileSync(setupPath(), randomBytes(24).toString('base64url'), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  return true;
}

export async function claimStudioAdministration(key: string) {
  const session = await sessionAccount();
  if (!session || !studioSetupAvailable() || key.length !== 32) return false;
  if (!timingSafeEqual(Buffer.from(digest(key)), Buffer.from(digest(readFileSync(setupPath(), 'utf8').trim())))) return false;
  return !!database().prepare('INSERT OR IGNORE INTO studio_owner VALUES (1, ?)').run(Number(session.account_id)).changes;
}
