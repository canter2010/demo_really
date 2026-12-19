import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { redirect } from 'next/navigation';
import { Entry } from '@/components/Entry';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { WelcomeGallery } from '@/components/home/WelcomeGallery';
import { ProductShelf, StudioShowcase } from '@/components/home/StudioShowcase';
import { hasStudioSession } from '@/lib/studio-auth.server';
import { studioDestination } from '@/lib/studio-admin.server';
import { hasSession } from '@/lib/session';
import './welcome.css';

export default async function Welcome({ searchParams }: { searchParams: Promise<{ turno?: string }> }) {
  if (await hasStudioSession()) redirect(await studioDestination());
  if (await hasSession()) redirect((await searchParams).turno === '1' ? '/inicio#reservas' : '/inicio');
  return (
    <div className="welcome">
      <header>
        <div className="welcome-bar">
          <BrandLogo className="welcome-logo" />

          <Entry />
        </div>
      </header>
      <main>
        <section className="cover" id="cortes">
          <h1>Really Style <em>Studio</em></h1>
          <WelcomeGallery />
          <p className="studio-motto">Un corte que te quede bien hoy <em>y cada mañana.</em></p>
          <Link className="studio-button primary-button reserve-turn" href="/?auth=login&turno=1" replace scroll={false} aria-haspopup="dialog">
            <CalendarDays size={19} /> Reservar turno
          </Link>
        </section>
        <div className="welcome-inner">
          <StudioShowcase />
          <ProductShelf />
        </div>
        <footer><BrandLogo className="block w-32" /></footer>
      </main>
    </div>
  );
}
