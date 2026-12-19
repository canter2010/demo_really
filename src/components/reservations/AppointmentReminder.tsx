'use client';

import Image from 'next/image';
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { modalities, type Service } from '@/data/studio';
import { boliviaDate, durationLabel } from '@/lib/studio';

const key = 'really-studio-appointment-reminder';
const reminderSchema = z.object({
  service: z.string(),
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  modality: z.enum(modalities).optional(),
});
type Reminder = z.infer<typeof reminderSchema>;

function subscribe(callback: () => void) {
  window.addEventListener(key, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(key, callback);
    window.removeEventListener('storage', callback);
  };
}

function readReminder() {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveAppointmentReminder(reminder: Reminder) {
  try {
    window.localStorage.setItem(key, JSON.stringify(reminder));
    window.dispatchEvent(new Event(key));
  } catch {
    // Opening WhatsApp still works when browser storage is unavailable.
  }
}

function parseReminder(raw: string | null) {
  if (!raw) return;
  try {
    const result = reminderSchema.safeParse(JSON.parse(raw));
    if (result.success) return result.data;
  } catch {
    // An invalid browser entry has no reminder to show.
  }
}

export function AppointmentReminder({ services }: { services: readonly Service[] }) {
  const reminder = parseReminder(useSyncExternalStore(subscribe, readReminder, () => null));
  if (!reminder || reminder.date < boliviaDate()) return null;
  const service = services.find(({ slug }) => slug === reminder.service);
  if (!service) return null;

  const date = new Intl.DateTimeFormat('es-BO', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(reminder.date + 'T00:00:00Z'));

  return (
    <section className="appointment-reminder" aria-labelledby="appointment-reminder-title">
      <Image className="appointment-reminder-photo" src={service.image ?? `/images/services/${service.slug}.webp?v=2`} alt="" width={96} height={96} />
      <div className="appointment-reminder-summary">
        <div>
          <h2 id="appointment-reminder-title">Recordatorio de reserva</h2>
          <p><strong>{service.name}</strong></p>
        </div>
        <div className="appointment-reminder-details">
          <p>{date} · {reminder.time}</p>
          <p className="appointment-status">
            {service.durationMinutes && <>Duración estimada: {durationLabel(service)}</>}
            {reminder.modality && <> · {reminder.modality}</>}
          </p>
        </div>
        <p className="appointment-reminder-welcome"><strong>¡Te esperamos!</strong></p>
      </div>
    </section>
  );
}
