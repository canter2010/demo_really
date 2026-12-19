import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { products, services, type Product, type Service } from '@/data/studio';
import { isStudioAdmin, studioAccountId } from './studio-auth.server';
import { bookingClosingTime, bookingOpeningTime, shiftBookingTime } from './booking-time';

export type Barber = { slug: string; name: string; description: string; image: string; active: boolean };
export type BarberPause = { id: string; from: string; until: string } & ({ date: string } | { weekday: number });
export type BarberAgenda = { accountId?: number; email?: string; opening?: string; closing?: string; pauses: BarberPause[] };
export type Promotion = { slug: string; name: string; description: string; image: string; from: string; until: string; active: boolean };
export type Schedule = { opening: string; closing: string; closedDates: string[]; closedWeekdays: number[] };
export type StudioConfig = {
  services: (Service & { active: boolean })[];
  products: (Product & { active: boolean })[];
  barbers: Barber[];
  promotions: Promotion[];
  schedule: Schedule;
  barberAgendas: Record<string, BarberAgenda>;
};

let db: DatabaseSync | undefined;
function database() {
  if (!db) {
    const directory = (process.env.STUDIO_LOCAL_DATA_DIR ?? join(process.cwd(), '.studio-data'));
    mkdirSync(directory, { recursive: true });
    db = new DatabaseSync(join(directory, 'administration.sqlite'));
    db.exec('PRAGMA busy_timeout = 5000; CREATE TABLE IF NOT EXISTS settings (section TEXT PRIMARY KEY, value TEXT NOT NULL)');
  }
  return db;
}

const featuredGroups = [
  { slug: 'grupo-2303', image: '/images/products/grupo-2303-natural.webp', name: 'Productos Nishman', description: 'Ceras y pastas para dar textura, volumen y control, con acabados mate o brillantes.' },
  { slug: 'grupo-2295', image: '/images/products/grupo-2295-natural.webp', name: 'Pastas y ceras Nishman con acabado mate', description: 'Pastas y ceras para dar textura y volumen, con fijación flexible o ultra fuerte y acabado mate.' },
  { slug: 'grupo-2300', image: '/images/products/grupo-2300-natural.webp', name: 'Ceras Nishman Aqua Wax 07 y 08', description: 'Ceras a base de agua con fijación fuerte y duradera. La 07 da alto brillo y la 08 deja un acabado mate natural.' },
];

const defaults: StudioConfig = {
  services: services.map(service => ({ ...service, active: true })),
  products: products.map(product => ({ ...product, thumbnail: product.image.replace(/-natural\.webp$/, '-recorte.webp'), active: true })),
  barbers: [],
  barberAgendas: {},
  promotions: featuredGroups.map(item => ({ ...item, from: '', until: '', active: true })),
  schedule: { opening: bookingOpeningTime, closing: bookingClosingTime, closedDates: [], closedWeekdays: [] },
};

export function studioConfig<K extends keyof StudioConfig>(section: K): StudioConfig[K] {
  if (process.env.VERCEL && !process.env.STUDIO_LOCAL_DATA_DIR) return defaults[section];
  const row = database().prepare('SELECT value FROM settings WHERE section = ?').get(section);
  return row ? JSON.parse(String(row.value)) as StudioConfig[K] : defaults[section];
}

export function updateStudioConfig<K extends keyof StudioConfig>(section: K, value: StudioConfig[K]) {
  database().prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT(section) DO UPDATE SET value = excluded.value')
    .run(section, JSON.stringify(value));
}

export function isStudioClosed(schedule: Schedule, date: string) {
  return schedule.closedDates.includes(date) || schedule.closedWeekdays.includes(new Date(date + 'T12:00:00Z').getUTCDay());
}

export function barberForAccount(accountId: number | undefined) {
  if (!accountId) return undefined;
  const agendas = studioConfig('barberAgendas');
  return studioConfig('barbers').find(barber => barber.active && agendas[barber.slug]?.accountId === accountId);
}

export function barberSchedule(slug: string | undefined) {
  const schedule = studioConfig('schedule');
  const agenda = slug ? studioConfig('barberAgendas')[slug] : undefined;
  return {
    ...schedule,
    opening: agenda?.opening ?? schedule.opening,
    closing: agenda?.closing ?? schedule.closing,
    pauses: agenda?.pauses ?? [],
  };
}

export async function studioDestination() {
  if (await isStudioAdmin()) return '/admin';
  return barberForAccount(await studioAccountId()) ? '/agenda' : '/estudio';
}

export function barberPauseIntervals(pauses: BarberPause[], date: string) {
  const nextDay = shiftBookingTime(date, '00:00', 24 * 60).slice(0, 10);
  return [date, nextDay].flatMap(day => {
    const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
    return pauses.filter(pause => 'date' in pause ? pause.date === day : pause.weekday === weekday)
      .map(pause => ({ starts_at: day + 'T' + pause.from, ends_at: day + 'T' + pause.until }));
  });
}
