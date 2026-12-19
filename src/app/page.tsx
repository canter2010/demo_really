import { PortfolioCarousel } from '@/components/home/PortfolioCarousel';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { studioDestination } from '@/lib/studio-admin.server';
import { ArrowUpRight, MapPin, MessageCircle } from 'lucide-react';
import { site } from '@/config/site';
import { whatsappUrl } from '@/lib/studio';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Section } from '@/components/ui/Section';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { hasStudioSession } from '@/lib/studio-auth.server';

export const runtime = 'nodejs';

export default async function Home() {
  const signedIn = await hasStudioSession();
  if (signedIn) {
    const destination = await studioDestination();
    if (destination !== '/estudio') redirect(destination);
  }
  const contact = whatsappUrl('Hola, Really Style Studio. Quisiera consultar sobre sus servicios.');
  const entry = signedIn ? '/estudio' : '/acceso';

  return (
    <>
      <header className="studio-header">
        <nav className="studio-shell welcome-nav" aria-label="Navegación principal">
          <Link href="/" aria-label="Really Style Studio, inicio"><BrandLogo className="block w-30" /></Link>
          <div className="welcome-actions">
            <div className="welcome-theme"><ThemeToggle /></div>
            <Link className="studio-button primary-button" href={entry}>
              {signedIn ? 'Entrar al estudio' : 'Iniciar sesión'}
            </Link>
          </div>
        </nav>
      </header>
      <main className="studio-shell welcome-main">
        <section className="portfolio-hero" aria-labelledby="welcome-title">
          <h1 id="welcome-title">Really Style <em>Studio</em></h1>
          <PortfolioCarousel />
          <div className="portfolio-actions">
            <Link className="studio-button primary-button" href={signedIn ? entry : '/acceso?modo=registro'}>
              {signedIn ? 'Entrar al estudio' : 'Crear cuenta'} <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <Section id="contacto" title="Visítanos o escríbenos">
          <div className="portfolio-contact">
            <a className="studio-button outline-button" href={site.barbershop.mapsUrl} target="_blank" rel="noreferrer">
              <MapPin size={17} aria-hidden="true" /> {site.barbershop.name}
            </a>
            {contact && <a className="studio-button outline-button" href={contact} target="_blank" rel="noreferrer">
              <MessageCircle size={17} aria-hidden="true" /> WhatsApp
            </a>}
          </div>
        </Section>
      </main>
    </>
  );
}
