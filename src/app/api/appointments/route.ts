import { z } from 'zod';
import { site } from '@/config/site';
import { reserveAppointmentSlot } from '@/lib/appointment-slots.server';
import { boliviaDate } from '@/lib/studio';

export const runtime = 'nodejs';

const schema = z.object({
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  requestId: z.uuid(),
});

export async function POST(request: Request) {
  const slot = schema.safeParse(await request.json().catch(() => null));
  if (!slot.success) {
    return Response.json({ message: 'Revisa la fecha y hora.' }, { status: 400 });
  }
  const now = new Date();
  const today = boliviaDate(now);
  const currentTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now);

  if (slot.data.date < today || (slot.data.date === today && slot.data.time <= currentTime)) {
    return Response.json({ message: 'Elige una fecha y hora futuras.' }, { status: 400 });
  }

  try {
    const reserved = await reserveAppointmentSlot(slot.data);
    return reserved
      ? Response.json({ reserved: true })
      : Response.json({ message: 'Esa hora ya está reservada. Elige otra.' }, { status: 409 });
  } catch (error) {
    console.error('No se pudo guardar el horario de reserva.', error);
    return Response.json({ message: 'No pudimos comprobar la hora. Intenta de nuevo.' }, { status: 503 });
  }
}
