'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { studioDestination } from '@/lib/studio-admin.server';
import { boliviaDate } from '@/lib/studio';
import { closeStudioSession, openStudioSession, registerStudioAccount, verifyStudioPassword } from '@/lib/studio-auth.server';

const credentials = z.object({
  email: z.email().max(254).transform(value => value.toLowerCase()).refine(value => value.endsWith('@gmail.com')),
  password: z.string().min(8).max(128),
});
const registration = credentials.extend({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[\d ()-]{7,24}$/).refine(value => value.replace(/\D/g, '').length >= 7),
  birthday: z.iso.date().refine(value => value <= boliviaDate()),
});

export async function signIn(form: FormData) {
  const data = credentials.safeParse(Object.fromEntries(form));
  if (!data.success) redirect('/acceso?error=credentials');
  const account = await verifyStudioPassword(data.data.email, data.data.password);
  if (!account) redirect('/acceso?error=credentials');
  await openStudioSession(account);
  redirect(await studioDestination());
}

export async function signUp(form: FormData) {
  const data = registration.safeParse(Object.fromEntries(form));
  if (!data.success) redirect('/acceso?modo=registro&error=fields');
  const account = await registerStudioAccount(data.data);
  if (!account) redirect('/acceso?modo=registro&error=duplicate');
  await openStudioSession(account);
  redirect('/estudio');
}

export async function signOut() {
  await closeStudioSession();
  redirect('/');
}
