import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const name = 'really-session';

function sign(value: string) {
  const key = process.env.SESSION_SECRET;
  if (!key) throw new Error('Configura SESSION_SECRET');
  return createHmac('sha256', key).update(value).digest('hex');
}

export async function hasSession() {
  const value = (await cookies()).get(name)?.value;
  if (!value) return false;
  const [expiry, nonce, signature] = value.split('.');
  if (!nonce || !signature || !(Number(expiry) > Date.now())) return false;
  const expected = Buffer.from(sign(expiry + '.' + nonce));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function startSession(token: string) {
  const now = Date.now();
  let expiry = now + 30 * 60_000;
  const parts = token.split('.');
  if (parts.length === 3) {
    try {
      const { exp } = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
      if (exp != null) expiry = Math.min(expiry, exp * 1000);
    } catch {
      return false;
    }
  }
  if (!(expiry > now)) return false;
  const value = expiry + '.' + randomBytes(16).toString('hex');
  (await cookies()).set(name, value + '.' + sign(value), {
    expires: new Date(expiry), httpOnly: true, sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production', path: '/',
  });
  return true;
}

export async function clearSession() {
  (await cookies()).delete(name);
}
