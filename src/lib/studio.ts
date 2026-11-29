import { site } from '@/config/site';
import type { Service } from '@/data/studio';

export function whatsappUrl(message: string) {
  const number = site.whatsappNumber?.trim();
  return number && /^\d{7,15}$/.test(number)
    ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
    : undefined;
}

export function boliviaDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: site.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (name: string) => parts.find(({ type }) => type === name)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function priceLabel(service: Service) {
  if (service.price === undefined) return '';
  return `${service.diagnosis ? 'Desde ' : ''}${service.price} Bs`;
}

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [hours ? hours + ' h' : '', remainder ? remainder + ' min' : ''].filter(Boolean).join(' ');
}

export function durationLabel(service: Service) {
  if (!service.durationMinutes) return undefined;
  const maximum = formatMinutes(service.durationMinutes);
  return service.minimumDurationMinutes
    ? formatMinutes(service.minimumDurationMinutes) + ' a ' + maximum
    : maximum;
}
