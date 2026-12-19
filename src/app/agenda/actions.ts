'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { cancelBarberAppointment } from '@/lib/appointment-slots.server';
import { barberForAccount } from '@/lib/studio-admin.server';
import { studioAccountId } from '@/lib/studio-auth.server';
import { agendaClock } from './clock';

export async function cancelAppointment(form: FormData) {
  const account = await studioAccountId();
  if (!account) redirect('/acceso');
  const barber = barberForAccount(account);
  const id = z.uuid().safeParse(form.get('id'));
  if (!barber || !id.success) redirect('/agenda?estado=no-cancelada');
  const cancelled = cancelBarberAppointment(barber.slug, id.data, agendaClock());
  revalidatePath('/agenda');
  redirect('/agenda?estado=' + (cancelled ? 'cancelada' : 'no-cancelada'));
}
