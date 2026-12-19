import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { studioDestination } from '@/lib/studio-admin.server';
import { findOrCreateGoogleAccount, openStudioSession } from '@/lib/studio-auth.server';

const flowCookie = 'really_google_flow';
const origin = 'http://localhost:3001';
const callback = origin + '/api/acceso/google';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const fail = (error = 'google') => NextResponse.redirect(origin + '/acceso?error=' + error);
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: secret } = process.env;
  if (!clientId || !secret) return fail();

  const store = await cookies();
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (code || state || url.searchParams.has('error')) {
    const [expected, verifier] = store.get(flowCookie)?.value.split('.') ?? [];
    store.delete(flowCookie);
    if (!code || !state || state !== expected || !verifier) return fail();

    try {
      const token = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({ code, client_id: clientId, client_secret: secret, redirect_uri: callback, grant_type: 'authorization_code', code_verifier: verifier }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!token.ok) return fail();
      const { access_token: accessToken } = await token.json();
      if (typeof accessToken !== 'string') return fail();
      const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: 'Bearer ' + accessToken },
        signal: AbortSignal.timeout(10_000),
      });
      if (!info.ok) return fail();
      const { sub, name, email, email_verified: verified } = await info.json();
      if (typeof sub !== 'string' || typeof email !== 'string' || verified !== true || !email.toLowerCase().endsWith('@gmail.com')) return fail();
      const account = findOrCreateGoogleAccount(sub, typeof name === 'string' ? name : email, email.toLowerCase());
      if (!account) return fail('duplicate');
      await openStudioSession(account);
      return NextResponse.redirect(origin + await studioDestination());
    } catch {
      return fail();
    }
  }

  const nonce = randomBytes(24).toString('base64url');
  const verifier = randomBytes(32).toString('base64url');
  store.set(flowCookie, nonce + '.' + verifier, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 600 });
  const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  google.search = new URLSearchParams({
    client_id: clientId, redirect_uri: callback, response_type: 'code', scope: 'openid email profile',
    state: nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
  }).toString();
  return NextResponse.redirect(google);
}
