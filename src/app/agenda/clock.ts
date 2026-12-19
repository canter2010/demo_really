import { site } from '@/config/site';
import { boliviaDate } from '@/lib/studio';

export function agendaClock() {
  const now = new Date();
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).format(now);
  return boliviaDate(now) + 'T' + time.slice(0, 5);
}
