import { z } from 'zod';
import { modalities, services } from '@/data/studio';
import { site } from '@/config/site';
import { listAvailableTimes, reserveAppointmentSlot } from '@/lib/appointment-slots.server';
import { bookingOpeningTime, legacyDurationMinutes } from '@/lib/booking-time';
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
  const now = new Date();
  const today = boliviaDate(now);
  const currentTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now);
  return { today, currentTime };
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const date = schema.shape.date.safeParse(query.get('date'));
  const service = services.find(({ slug }) => slug === query.get('service'));
  if (!date.success || !service) {
    return Response.json({ message: 'Selecciona un servicio y una fecha válidos.' }, { status: 400 });
  }
  const { today, currentTime } = bookingClock();
  try {
    const times = date.data < today ? [] : await listAvailableTimes(
      date.data, service.durationMinutes ?? legacyDurationMinutes, date.data === today ? currentTime : '',
    );
    return Response.json({ times }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ message: 'No pudimos consultar los horarios.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const slot = schema.safeParse(await request.json().catch(() => null));
  if (!slot.success) {
    return Response.json({ message: 'Revisa la fecha y hora.' }, { status: 400 });
  }
  const service = services.find(({ slug }) => slug === slot.data.service);
  if (!service) {
    return Response.json({ message: 'Selecciona un servicio válido.' }, { status: 400 });
  }

  if (slot.data.time < bookingOpeningTime) {
    return Response.json({ message: 'Las citas comienzan a las 8:00 a. m.' }, { status: 400 });
  }

  const { today, currentTime } = bookingClock();

  if (slot.data.date < today || (slot.data.date === today && slot.data.time <= currentTime)) {
    return Response.json({ message: 'Elige una fecha y hora futuras.' }, { status: 400 });
  }

  try {
    const reserved = await reserveAppointmentSlot({ ...slot.data, durationMinutes: service.durationMinutes ?? legacyDurationMinutes });
    return reserved
      ? Response.json({ reserved: true })
      : Response.json({ message: 'El servicio y su hora de preparación se cruzan con otra cita. Elige otro horario.' }, { status: 409 });
  } catch (error) {
    console.error('No se pudo guardar el horario de reserva.', error);
    return Response.json({ message: 'No pudimos comprobar la hora. Intenta de nuevo.' }, { status: 503 });
  }
}
