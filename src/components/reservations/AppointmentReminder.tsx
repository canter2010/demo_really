'use client';

import { CalendarDays } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { services } from '@/data/studio';
import { boliviaDate } from '@/lib/studio';

const key = 'really-studio-appointment-reminder';
const reminderSchema = z.object({ service: z.string(), date: z.iso.date(), time: z.iso.time({ precision: -1 }) });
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

export function saveAppointmentReminder(reminder: Reminder | null) {
  try {
    if (reminder) window.localStorage.setItem(key, JSON.stringify(reminder));
    else window.localStorage.removeItem(key);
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

export function AppointmentReminder() {
  const reminder = parseReminder(useSyncExternalStore(subscribe, readReminder, () => null));
  if (!reminder || reminder.date < boliviaDate()) return null;
  const service = services.find(({ slug }) => slug === reminder.service);
  if (!service) return null;

  const date = new Intl.DateTimeFormat('es-BO', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(reminder.date + 'T00:00:00Z'));

  return (
    <section className="appointment-reminder" aria-labelledby="appointment-reminder-title">
      <CalendarDays size={25} aria-hidden="true" />
      <div>
        <h2 id="appointment-reminder-title">Recordatorio de cita</h2>
        <p><strong>{service.name}</strong> · {date} · {reminder.time}</p>
        <p className="appointment-status">Pendiente de confirmación. Revisa la conversación con el estudio en WhatsApp.</p>
      </div>
      <button className="studio-button outline-button" type="button" onClick={() => saveAppointmentReminder(null)}>
        Quitar recordatorio
      </button>
    </section>
  );
}
