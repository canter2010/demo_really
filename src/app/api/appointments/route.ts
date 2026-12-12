import { hasSession } from '@/lib/session';
import { z } from 'zod';
import { modalities, services } from '@/data/studio';
import { site } from '@/config/site';
import { listAvailableTimes, reserveAppointmentSlot } from '@/lib/appointment-slots.server';
import { bookingNoticeCutoff, fitsBookingHours, legacyDurationMinutes } from '@/lib/booking-time';
import { boliviaDate } from '@/lib/studio';

export const runtime = 'nodejs';

const schema = z.object({
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  requestId: z.uuid(),
  service: z.string(),
  modality: z.enum(modalities),
});

function bookingClock() {
  const now = new Date(Math.ceil(Date.now() / 60_000) * 60_000);
  const today = boliviaDate(now);
  const currentTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now);
  return today + 'T' + currentTime;
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const date = schema.shape.date.safeParse(query.get('date'));
  const service = services.find(({ slug }) => slug === query.get('service'));
  if (!date.success || !service) {
    return Response.json({ message: 'Selecciona un servicio y una fecha válidos.' }, { status: 400 });
  }
  const earliest = bookingClock();
  try {
    const times = date.data < earliest.slice(0, 10) ? [] : await listAvailableTimes(
      date.data, service.durationMinutes ?? legacyDurationMinutes, earliest,
    );
    return Response.json({ times }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('No se pudieron consultar los horarios.', error instanceof Error ? error.name : 'Error');
    return Response.json({ message: 'No pudimos consultar los horarios.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await hasSession())) {
    return Response.json({ message: 'Inicia sesión para reservar tu turno.' }, { status: 401 });
  }
  const slot = schema.safeParse(await request.json().catch(() => null));
  if (!slot.success) {
    return Response.json({ message: 'Revisa la fecha y hora.' }, { status: 400 });
  }
  const service = services.find(({ slug }) => slug === slot.data.service);
  if (!service) {
    return Response.json({ message: 'Selecciona un servicio válido.' }, { status: 400 });
  }

  const duration = service.durationMinutes ?? legacyDurationMinutes;
  if (!fitsBookingHours(slot.data.time)) {
    return Response.json({ message: 'Elige un horario en punto o a media hora entre las 8:00 a. m. y las 7:00 p. m.' }, { status: 400 });
  }

  if (bookingNoticeCutoff(slot.data.date, slot.data.time) < bookingClock()) {
    return Response.json({ message: 'Reserva con al menos una hora de anticipación.' }, { status: 400 });
  }

  try {
    const reserved = await reserveAppointmentSlot({ ...slot.data, durationMinutes: duration });
    return reserved
      ? Response.json({ reserved: true })
      : Response.json({ message: 'El servicio y su hora de preparación se cruzan con otra cita. Elige otro horario.' }, { status: 409 });
  } catch (error) {
    console.error('No se pudo guardar el horario de reserva.', error);
    return Response.json({ message: 'No pudimos comprobar la hora. Intenta de nuevo.' }, { status: 503 });
  }
}
