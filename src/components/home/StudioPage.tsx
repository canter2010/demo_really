'use client';

import Image from 'next/image';
import { signOut } from '@/app/acceso/actions';
import { useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Menu, MessageCircle, X } from 'lucide-react';
import { AnnouncementCarousel } from '@/components/announcements/AnnouncementCarousel';
import { AppointmentReminder } from '@/components/reservations/AppointmentReminder';
import { BookingForm } from '@/components/reservations/BookingForm';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Section } from '@/components/ui/Section';
import { site } from '@/config/site';
import type { Barber, Promotion } from '@/lib/studio-admin.server';
import { navigation, type Product, type Service } from '@/data/studio';
import { durationLabel, priceLabel, whatsappUrl } from '@/lib/studio';
import { ProductCard } from './StudioCatalogs';
import { StudioHeroCarousel } from './StudioHeroCarousel';

const productCategory = 'Productos en venta';

export function StudioPage({ services, products, barbers, promotions }: {
  services: Service[]; products: Product[]; barbers: Barber[]; promotions: Promotion[];
}) {
  const categories = ['Todos', ...new Set(services.map(service => service.category)), productCategory];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [category, setCategory] = useState('Todos');
  const serviceDialog = useRef<HTMLDialogElement>(null);
  const [openService, setOpenService] = useState<Service>();
  const [highlightedService, setHighlightedService] = useState<string>();
  const [selection, setSelection] = useState<{ slug: string }>();
  const contact = whatsappUrl('Hola, Really Style Studio. Quisiera consultar sobre sus servicios.');

  return (
    <>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <header className="studio-header">
        <nav className="studio-nav studio-shell" aria-label="Navegación principal">
          <a href="#" onClick={() => setMobileOpen(false)}><BrandLogo className="nav-brand block w-27 sm:w-30" /></a>
          <ul id="studio-navigation" className={`studio-nav-links ${mobileOpen ? 'is-open' : ''}`}>
            <li><a href="#" onClick={() => setMobileOpen(false)}>Inicio</a></li>
            {navigation.map(([label, id]) => <li key={id}><a href={`#${id}`} onClick={() => setMobileOpen(false)}>{label}</a></li>)}
            <li><form action={signOut}><button className="text-link" type="submit">Cerrar sesión</button></form></li>
            <li className="nav-theme-mobile">
              <span className="nav-theme-label">Tema visual</span>
              <ThemeToggle />
            </li>
          </ul>
          <div className="nav-actions">
            <div className="nav-theme-desktop"><ThemeToggle /></div>
            <a className="studio-button primary-button nav-booking" href="#reservas" onClick={() => setMobileOpen(false)}>Reservar cita</a>
            <button className="studio-button menu-toggle" type="button" aria-controls="studio-navigation" aria-expanded={mobileOpen} aria-label="Menú" onClick={() => setMobileOpen(!mobileOpen)}><Menu size={21} aria-hidden="true" /></button>
          </div>
        </nav>
      </header>
      <main id="contenido" className="studio-shell">
        <section className="studio-hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">Barbería · Color · Cuidado masculino</p>
            <h1 id="hero-title">Tu estilo, tu <em>mejor versión.</em></h1>
            <p className="hero-description">Cortes, color y cuidado personal. Reserva por WhatsApp.</p>
            <div className="studio-actions">
              <a className="studio-button primary-button" href="#reservas">Reservar cita <ArrowUpRight size={18} aria-hidden="true" /></a>
              <a className="studio-button outline-button" href="#servicios">Explorar servicios <ArrowDown size={16} aria-hidden="true" /></a>
              <a className="text-link" href="#servicios" onClick={() => setCategory(productCategory)}>Ver productos</a>
            </div>
          </div>
          <StudioHeroCarousel />
        </section>
        <AppointmentReminder services={services} />

        <Section id="anuncios" title="Anuncios">
          <AnnouncementCarousel products={products} promotions={promotions} />
        </Section>
        <Section id="servicios" title="Servicios">
          <div className="filters" aria-label="Categorías de servicios">
            {categories.map((item) => <button key={item} className="filter-button" aria-pressed={category === item} type="button" onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <div className="catalog-grid">
            {services.filter((service) => category === 'Todos' || service.category === category).map((service) => (
              <article key={service.slug} className={`studio-card service-card${highlightedService === service.slug ? ' service-card-highlighted' : ''}`}>
                <button type="button" className="service-photo" aria-haspopup="dialog" aria-label={`Ver foto de ${service.name}`} onClick={() => {
                  setHighlightedService(service.slug);
                  setOpenService(service);
                  serviceDialog.current?.showModal();
                }}>
                  <Image src={service.image ?? `/images/services/${service.slug}.webp?v=2`} style={{ objectPosition: service.imagePosition }} alt="" fill sizes="(max-width: 374px) 100vw, (max-width: 760px) 50vw, 33vw" />
                </button>
                <div className="service-card-body">
                  <h3>{service.name}</h3>
                  <div className="catalog-card-details">
                    {service.durationMinutes && <p>Duración estimada: {durationLabel(service)}</p>}
                    {service.diagnosis && <p>Diagnóstico previo</p>}
                  </div>
                  <div className="card-bottom">
                    <strong>{priceLabel(service) || 'Consultar precio'}</strong>
                    <a className="text-link" href="#reservas" onClick={() => {
                      setHighlightedService(service.slug);
                      setSelection({ slug: service.slug });
                    }} aria-label={`Reservar ${service.name}`}>Reservar <ArrowUpRight size={15} aria-hidden="true" /></a>
                  </div>
                </div>
              </article>
            ))}
            {(category === 'Todos' || category === productCategory) && products.map((product) => <ProductCard key={product.slug} item={product} />)}
          </div>
          <dialog ref={serviceDialog} className="service-dialog" aria-labelledby="service-dialog-title">
              <div className="service-dialog-header">
                <h3 id="service-dialog-title">{openService?.name ?? 'Detalle del servicio'}</h3>
                <button type="button" className="studio-button icon-button" aria-label="Cerrar servicio" onClick={() => serviceDialog.current?.close()}><X size={20} aria-hidden="true" /></button>
              </div>
            {openService && <>
              <div className="service-dialog-image">
                <Image src={openService.image ?? `/images/services/${openService.slug}.webp?v=2`} style={{ objectPosition: openService.imagePosition }} alt="" width={900} height={900} sizes="(max-width: 760px) 90vw, 46rem" />
              </div>
              <div className="service-dialog-body">
                <p>{openService.description}</p>
                {openService.durationMinutes && <p>Duración estimada: {durationLabel(openService)}.</p>}
                {openService.diagnosis && <p>Requiere diagnóstico previo.</p>}
                <div className="card-bottom">
                  <strong>{priceLabel(openService) || 'Consultar precio'}</strong>
                  <a className="studio-button primary-button" href="#reservas" onClick={() => {
                    setSelection({ slug: openService.slug });
                    serviceDialog.current?.close();
                  }}>Reservar <ArrowUpRight size={16} aria-hidden="true" /></a>
                </div>
              </div>
            </>}
          </dialog>
        </Section>
        {barbers.length > 0 && <Section id="equipo" title="Nuestro equipo">
          <div className="catalog-grid">
            {barbers.map(barber => <article className="studio-card" key={barber.slug}>
              {barber.image && <div className="service-photo"><Image src={barber.image} alt="" fill sizes="(max-width: 510px) 100vw, 33vw" /></div>}
              <h3>{barber.name}</h3>
              <p>{barber.description}</p>
            </article>)}
          </div>
        </Section>}
        <Section id="reservas" title="Reserva tu cita" description="Elige un servicio y tu horario preferido.">
          <BookingForm selection={selection} services={services} barbers={barbers} />
        </Section>
      </main>
      <footer className="studio-footer">
        <div className="studio-shell footer-inner">
          <strong>{site.name}</strong>
        </div>
      </footer>
      {contact && <a className="whatsapp-float" href={contact} target="_blank" rel="noreferrer" aria-label="Contactar por WhatsApp"><MessageCircle aria-hidden="true" /></a>}
    </>
  );
}
