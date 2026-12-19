import { hasSession } from '@/lib/session';
import { z } from 'zod';
import { hasStudioSession } from '@/lib/studio-auth.server';
import { modalities } from '@/data/studio';
import { barberPauseIntervals, barberSchedule, isStudioClosed, studioConfig } from '@/lib/studio-admin.server';
import { site } from '@/config/site';
import { listAvailableTimes, reserveAppointmentSlot } from '@/lib/appointment-slots.server';
import { bookingNoticeCutoff, fitsBookingHours, legacyDurationMinutes, shiftBookingTime } from '@/lib/booking-time';
import { boliviaDate } from '@/lib/studio';

export const runtime = 'nodejs';

const schema = z.object({
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  requestId: z.uuid(),
  service: z.string(),
  customerName: z.string().trim().min(1).max(120).optional(),
  modality: z.enum(modalities),
  barber: z.string().max(100).optional(),
});

function isValidBarber(slug: string | undefined) {
  const active = studioConfig('barbers').filter(item => item.active);
  return active.length ? active.some(item => item.slug === slug) : !slug;
}

function bookingClock() {
  const now = new Date(Math.ceil(Date.now() / 60_000) * 60_000);
  const today = boliviaDate(now);
  const currentTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now);
  return today + 'T' + currentTime;
}

export async function GET(request: Request) {
  if (!(await hasSession()) && !(await hasStudioSession())) return Response.json({ message: 'Inicia sesión para consultar o reservar una cita.' }, { status: 401 });
  const query = new URL(request.url).searchParams;
  const date = schema.shape.date.safeParse(query.get('date'));
  const service = studioConfig('services').find(({ slug, active }) => active && slug === query.get('service'));
  if (!date.success || !service) {
    return Response.json({ message: 'Selecciona un servicio y una fecha válidos.' }, { status: 400 });
  }
  const barber = query.get('barber') || undefined;
  if (!isValidBarber(barber)) return Response.json({ message: 'Selecciona un barbero disponible.' }, { status: 400 });
  const earliest = bookingClock();
  const schedule = barberSchedule(barber);
  const pauses = barberPauseIntervals(schedule.pauses, date.data);
  try {
    const times = date.data < earliest.slice(0, 10) || isStudioClosed(schedule, date.data) ? [] : await listAvailableTimes(
      date.data, service.durationMinutes ?? legacyDurationMinutes, earliest, schedule.opening, schedule.closing, barber, pauses,
    );
    return Response.json({ times }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('No se pudieron consultar los horarios.', error instanceof Error ? error.name : 'Error');
    return Response.json({ message: 'No pudimos consultar los horarios.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await hasSession()) && !(await hasStudioSession())) return Response.json({ message: 'Inicia sesión para consultar o reservar una cita.' }, { status: 401 });
  const slot = schema.safeParse(await request.json().catch(() => null));
  if (!slot.success) {
    return Response.json({ message: 'Revisa la fecha y hora.' }, { status: 400 });
  }
  const service = studioConfig('services').find(({ slug, active }) => active && slug === slot.data.service);
  if (!service) {
    return Response.json({ message: 'Selecciona un servicio válido.' }, { status: 400 });
  }

  const duration = service.durationMinutes ?? legacyDurationMinutes;
  const { barber, date, time } = slot.data;
  if (!isValidBarber(barber)) return Response.json({ message: 'Selecciona un barbero disponible.' }, { status: 400 });
  const schedule = barberSchedule(barber);
  const end = shiftBookingTime(date, time, duration);
  if (barberPauseIntervals(schedule.pauses, date).some(pause => pause.ends_at > date + 'T' + time && pause.starts_at < end)) {
    return Response.json({ message: 'El barbero tiene una pausa en ese horario.' }, { status: 409 });
  }
  if (isStudioClosed(schedule, slot.data.date) || !fitsBookingHours(slot.data.time, schedule.opening, schedule.closing)) {
    return Response.json({ message: 'Elige una fecha y hora dentro del horario disponible.' }, { status: 400 });
  }

  if (bookingNoticeCutoff(slot.data.date, slot.data.time, schedule.opening) < bookingClock()) {
    return Response.json({ message: 'Reserva con al menos una hora de anticipación.' }, { status: 400 });
  }

  try {
    const reserved = await reserveAppointmentSlot({ ...slot.data, serviceName: service.name, durationMinutes: duration });
    return reserved
      ? Response.json({ reserved: true })
      : Response.json({ message: 'El servicio y su hora de preparación se cruzan con otra cita. Elige otro horario.' }, { status: 409 });
  } catch (error) {
    console.error('No se pudo guardar el horario de reserva.', error);
    return Response.json({ message: 'No pudimos comprobar la hora. Intenta de nuevo.' }, { status: 503 });
  }
}
