'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { saveStudioImage } from '@/lib/studio-images.server';
import { claimStudioAdministration, isStudioAdmin, registerStudioAccount, studioAccountByEmail, studioAccountId } from '@/lib/studio-auth.server';
import { barberForAccount, studioConfig, updateStudioConfig } from '@/lib/studio-admin.server';

export async function claimAdmin(form: FormData) {
  const key = form.get('setupKey');
  if (typeof key !== 'string' || !await claimStudioAdministration(key)) redirect('/admin?estado=clave');
  redirect('/admin');
}

const details = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(3).max(800),
  active: z.boolean(),
});
const date = z.iso.date();
const hour = z.iso.time({ precision: -1 }).refine(value => value.endsWith(':00') || value.endsWith(':30'));

function saveItem<T extends { slug: string }>(items: T[], item: T) {
  const index = items.findIndex(value => value.slug === item.slug);
  return index < 0 ? [...items, item] : items.map(value => value.slug === item.slug ? item : value);
}

export async function saveAdmin(form: FormData) {
  if (!await isStudioAdmin()) redirect('/acceso');
  const section = form.get('section');
  const validSection = section === 'schedule' || section === 'services' || section === 'products' || section === 'barbers' || section === 'promotions';
  const target = '/admin?seccion=' + (validSection ? section : 'schedule');
  const invalid = () => redirect(target + '&estado=datos');
  if (section === 'schedule') {
    const parsed = z.object({ opening: hour, closing: hour, closedDates: z.array(date).max(100), closedWeekdays: z.array(z.coerce.number().int().min(0).max(6)) })
      .safeParse({
        opening: form.get('opening'), closing: form.get('closing'),
        closedDates: String(form.get('closedDates') ?? '').split(/[\s,]+/).filter(Boolean),
        closedWeekdays: form.getAll('closedWeekdays'),
      });
    if (!parsed.success || parsed.data.opening > parsed.data.closing) return invalid();
    updateStudioConfig('schedule', parsed.data);
  } else {
    const common = details.safeParse({
      name: form.get('name'), description: form.get('description'), active: form.has('active'),
    });
    if (!common.success) return invalid();
    const slug = String(form.get('slug') || randomUUID());
    const data = common.data;
    const photo = form.get('photo');
    async function imageFor(current: string | undefined, fallback: string) {
      if (!(photo instanceof File) || !photo.size) return current ?? fallback;
      try {
        return await saveStudioImage(photo);
      } catch {
        redirect(target + '&estado=foto');
      }
    }
    switch (section) {
      case 'services': {
        const extra = z.object({
          category: z.string().trim().min(2).max(60), durationMinutes: z.coerce.number().int().min(5).max(600),
          price: z.coerce.number().min(0).max(100000).optional(),
        }).safeParse({
          category: form.get('category'), durationMinutes: form.get('duration'), price: form.get('price') || undefined,
        });
        if (!extra.success) return invalid();
        const items = studioConfig('services');
        const previous = items.find(item => item.slug === slug);
        const image = await imageFor(previous?.image, '/images/studio/estudio-01.webp');
        updateStudioConfig('services', saveItem(studioConfig('services'), {
          ...previous, ...data, ...extra.data, slug, diagnosis: form.has('diagnosis'),
          minimumDurationMinutes: previous?.durationMinutes === extra.data.durationMinutes ? previous.minimumDurationMinutes : undefined,
          image,
        }));
        break;
      }
      case 'products': {
        const items = studioConfig('products');
        const previous = items.find(item => item.slug === slug);
        const image = await imageFor(previous?.image, '/images/products/grupo-2303-natural.webp');
        updateStudioConfig('products', saveItem(studioConfig('products'), {
          ...data, slug, image,
          thumbnail: previous?.image === image ? previous?.thumbnail : undefined,
        }));
        break;
      }
      case 'barbers': {
        const email = String(form.get('email') ?? '').trim().toLowerCase();
        let accountId = email ? studioAccountByEmail(email) : undefined;
        if (email && !accountId) {
          const credentials = z.object({
            email: z.email().max(254).refine(value => value.endsWith('@gmail.com')),
            password: z.string().min(8).max(128),
          }).safeParse({ email, password: form.get('initialPassword') });
          if (!credentials.success) redirect(target + '&estado=cuenta');
          accountId = await registerStudioAccount({ name: data.name, ...credentials.data });
          if (!accountId) redirect('/admin?estado=cuenta');
        }
        const agendas = studioConfig('barberAgendas');
        if (email && (!accountId || Object.entries(agendas).some(([key, agenda]) => key !== slug && agenda.accountId === accountId))) return invalid();
        const items = studioConfig('barbers');
        const image = await imageFor(items.find(item => item.slug === slug)?.image, '');
        updateStudioConfig('barbers', saveItem(studioConfig('barbers'), { ...data, slug, image }));
        updateStudioConfig('barberAgendas', { ...agendas, [slug]: { ...(agendas[slug] ?? { pauses: [] }), accountId, email } });
        break;
      }
      case 'promotions': {
        const dates = z.object({ from: z.union([date, z.literal('')]), until: z.union([date, z.literal('')]) }).safeParse({ from: form.get('from'), until: form.get('until') });
        if (!dates.success || (dates.data.from && dates.data.until && dates.data.from > dates.data.until)) return invalid();
        const previous = studioConfig('promotions').find(item => item.slug === slug);
        const image = await imageFor(previous?.image, '/images/studio/estudio-01.webp');
        updateStudioConfig('promotions', saveItem(studioConfig('promotions'), { ...data, ...dates.data, slug, image }));
        break;
      }
      default: return invalid();
    }
  }
  revalidatePath('/estudio');
  redirect(target + '&estado=guardado');
}

export async function saveBarberAgenda(form: FormData) {
  const account = await studioAccountId();
  if (!account) redirect('/acceso');
  const slug = String(form.get('slug') ?? '');
  const barber = studioConfig('barbers').find(item => item.slug === slug);
  const own = barberForAccount(account);
  const target = '/agenda?vista=horarios';
  if (!barber || own?.slug !== slug) redirect(target + '&estado=datos');

  const agendas = studioConfig('barberAgendas');
  const agenda = agendas[slug] ?? { pauses: [] };
  switch (form.get('operation')) {
    case 'hours': {
      const parsed = z.object({ opening: hour, closing: hour }).safeParse(Object.fromEntries(form));
      if (!parsed.success || parsed.data.opening > parsed.data.closing) redirect(target + '&estado=datos');
      Object.assign(agenda, parsed.data);
      break;
    }
    case 'pause':
    case 'weekly': {
      const time = z.iso.time({ precision: -1 });
      const range = z.object({ from: time, until: time });
      const schema = form.get('operation') === 'weekly'
        ? range.extend({ weekday: z.enum(['0', '1', '2', '3', '4', '5', '6']).transform(Number) })
        : range.extend({ date });
      const parsed = schema.safeParse(Object.fromEntries(form));
      if (!parsed.success || parsed.data.from >= parsed.data.until || agenda.pauses.length >= 100) redirect(target + '&estado=datos');
      agenda.pauses.push({ id: randomUUID(), ...parsed.data });
      break;
    }
    case 'resume':
      agenda.pauses = agenda.pauses.filter(pause => pause.id !== form.get('pauseId'));
      break;
    default:
      redirect(target + '&estado=datos');
  }
  updateStudioConfig('barberAgendas', { ...agendas, [slug]: agenda });
  revalidatePath('/estudio');
  redirect(target + '&estado=guardado');
}

export async function manageAdminItem(form: FormData) {
  if (!await isStudioAdmin()) redirect('/acceso');
  const section = z.enum(['services', 'products', 'barbers', 'promotions']).safeParse(form.get('section'));
  const operation = z.enum(['activate', 'deactivate', 'delete']).safeParse(form.get('operation'));
  const slug = String(form.get('slug') ?? '');
  if (!section.success || !operation.success || !slug) redirect('/admin?estado=datos');

  function change<T extends { slug: string; active: boolean }>(items: T[]): T[] {
    return operation.data === 'delete'
      ? items.filter(item => item.slug !== slug)
      : items.map(item => item.slug === slug ? { ...item, active: operation.data === 'activate' } : item);
  }

  switch (section.data) {
    case 'services': updateStudioConfig('services', change(studioConfig('services'))); break;
    case 'products': updateStudioConfig('products', change(studioConfig('products'))); break;
    case 'promotions': updateStudioConfig('promotions', change(studioConfig('promotions'))); break;
    case 'barbers': {
      updateStudioConfig('barbers', change(studioConfig('barbers')));
      if (operation.data === 'delete') {
        const agendas = studioConfig('barberAgendas');
        delete agendas[slug];
        updateStudioConfig('barberAgendas', agendas);
      }
      break;
    }
  }
  revalidatePath('/estudio');
  redirect('/admin?seccion=' + section.data + '&estado=guardado');
}
