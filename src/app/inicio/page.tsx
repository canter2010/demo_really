import { redirect } from 'next/navigation';
import { StudioPage } from '@/components/home/StudioPage';
import { studioConfig } from '@/lib/studio-admin.server';
import { boliviaDate } from '@/lib/studio';
import { hasSession } from '@/lib/session';

export const metadata = { robots: { index: false } };

export default async function Home() {
  if (!(await hasSession())) redirect('/');
  const today = boliviaDate();
  return <StudioPage legacySession
    services={studioConfig('services').filter(item => item.active)}
    products={studioConfig('products').filter(item => item.active)}
    barbers={studioConfig('barbers').filter(item => item.active)}
    promotions={studioConfig('promotions').filter(item => item.active && (!item.from || item.from <= today) && (!item.until || item.until >= today))}
  />;
}
