import { redirect } from 'next/navigation';
import { StudioPage } from '@/components/home/StudioPage';
import { hasStudioSession } from '@/lib/studio-auth.server';
import { studioConfig, studioDestination } from '@/lib/studio-admin.server';
import { boliviaDate } from '@/lib/studio';

export const runtime = 'nodejs';

export default async function Studio() {
  if (!await hasStudioSession()) redirect('/acceso');
  const today = boliviaDate();
  const destination = await studioDestination();
  if (destination !== '/estudio') redirect(destination);
  return <StudioPage
    services={studioConfig('services').filter(item => item.active)}
    products={studioConfig('products').filter(item => item.active)}
    barbers={studioConfig('barbers').filter(item => item.active)}
    promotions={studioConfig('promotions').filter(item => item.active && (!item.from || item.from <= today) && (!item.until || item.until >= today))}
  />;
}
