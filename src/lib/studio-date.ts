import { site } from '@/config/site';

export function studioDate() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: site.timeZone }).format(new Date());
}
