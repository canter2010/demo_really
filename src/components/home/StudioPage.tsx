'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Droplet, Menu, MessageCircle, Scissors, Sparkles, X } from 'lucide-react';
import { AnnouncementCarousel } from '@/components/announcements/AnnouncementCarousel';
import { AppointmentReminder } from '@/components/reservations/AppointmentReminder';
import { BookingForm } from '@/components/reservations/BookingForm';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Section } from '@/components/ui/Section';
import { site } from '@/config/site';
import { navigation, products, services, type Service } from '@/data/studio';
import { priceLabel, whatsappUrl } from '@/lib/studio';
import { ProductCard, StudioGallery } from './StudioCatalogs';

const productCategory = 'Productos en venta';
const categories = ['Todos', ...new Set(services.map((service) => service.category)), productCategory];

export function StudioPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [category, setCategory] = useState('Todos');
  const serviceDialog = useRef<HTMLDialogElement>(null);
  const [openService, setOpenService] = useState<Service>();
  const [selection, setSelection] = useState<{ slug: string }>();
  const contact = whatsappUrl('Hola, Really Style Studio. Quisiera consultar sobre sus servicios.');
  const chemicalContact = whatsappUrl('Hola, Really Style Studio. ¿Qué productos químicos capilares tienen disponibles y cuáles son sus precios?');

  return (
    <>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <div id="inicio" className="top-strip">
        <a href="#reservas">Atención con cita previa <ArrowUpRight size={14} aria-hidden="true" /></a>
      </div>
      <header className="studio-header">
        <nav className="studio-nav studio-shell" aria-label="Navegación principal">
          <a href="#inicio" onClick={() => setMobileOpen(false)}><BrandLogo className="block w-25 sm:w-28" /></a>
          <ul id="studio-navigation" className={`studio-nav-links ${mobileOpen ? 'is-open' : ''}`}>
            <li><a href="#inicio" onClick={() => setMobileOpen(false)}>Inicio</a></li>
            {navigation.map(([label, id]) => <li key={id}><a href={`#${id}`} onClick={() => setMobileOpen(false)}>{label}</a></li>)}
          </ul>
          <div className="nav-actions">
            <ThemeToggle />
            <a className="studio-button primary-button nav-booking" href="#reservas" onClick={() => setMobileOpen(false)}>Reservar cita</a>
            <button className="studio-button menu-toggle" type="button" aria-controls="studio-navigation" aria-expanded={mobileOpen} aria-label="Menú" onClick={() => setMobileOpen(!mobileOpen)}><Menu size={21} aria-hidden="true" /></button>
          </div>
        </nav>
      </header>
      <main id="contenido" className="studio-shell">
        <AppointmentReminder />

        <Section id="anuncios" title="Anuncios">
          <AnnouncementCarousel onSelectService={(slug) => setSelection({ slug })} onSelectProducts={() => setCategory(productCategory)} />
        </Section>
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
          <figure className="hero-picture">
            <Image src="/images/hero/editorial.webp?v=2" alt="Dos hombres con cortes contemporáneos de barbería" fill sizes="(max-width: 760px) 100vw, 52vw" preload />
          </figure>
        </section>
        <section className="discovery" aria-labelledby="discovery-title">
          <h2 id="discovery-title">¿Qué te gustaría hacer hoy?</h2>
          <div className="discovery-grid">
            {([
              ['Corte y barba', 'Dale forma a tu estilo', Scissors],
              ['Textura y color', 'Explora ondas, mechas y color', Sparkles],
              ['Cuidado personal', 'Elige un tratamiento', Droplet],
            ] as const).map(([label, detail, Icon]) => (
              <a key={label} className="discovery-link" href="#servicios" onClick={() => setCategory(label)}>
                <span className="discovery-icon"><Icon size={18} aria-hidden="true" /></span>
                <span><strong>{label}</strong><small>{detail}</small></span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
        <Section id="servicios" title="Servicios">
          <div className="filters" aria-label="Categorías de servicios">
            {categories.map((item) => <button key={item} className="filter-button" aria-pressed={category === item} type="button" onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <div className="catalog-grid">
            {services.filter((service) => category === 'Todos' || service.category === category).map((service) => (
              <article key={service.slug} className="studio-card service-card">
                <button type="button" className="service-photo" aria-haspopup="dialog" aria-label={`Ver foto de ${service.name}`} onClick={() => {
                  setOpenService(service);
                  serviceDialog.current?.showModal();
                }}>
                  <Image src={`/images/services/${service.slug}.webp?v=2`} alt="" fill sizes="(max-width: 510px) 100vw, (max-width: 760px) 50vw, 33vw" />
                </button>
                <div className="service-card-body">
                  <p className="eyebrow">{service.category}</p>
                  <h3>{service.name}</h3>
                  {service.diagnosis && <p>Diagnóstico previo</p>}
                  <div className="card-bottom">{service.price !== undefined && <strong>{priceLabel(service)}</strong>}<a className="text-link" href="#reservas" onClick={() => setSelection({ slug: service.slug })} aria-label={`Reservar ${service.name}`}>Reservar <ArrowUpRight size={15} aria-hidden="true" /></a></div>
                </div>
              </article>
            ))}
            {category === productCategory && products.map((product) => <ProductCard key={product.slug} item={product} />)}
            {(category === 'Todos' || category === productCategory) && (
              <article className="studio-card service-card">
                <a className="service-photo" href="#servicios" onClick={() => setCategory(productCategory)} aria-label="Ver venta de productos químicos capilares">
                  <Image src="/images/services/productos-quimicos.webp" alt="" fill sizes="(max-width: 510px) 100vw, 33vw" />
                </a>
                <div className="service-card-body">
                  <p className="eyebrow">Venta de productos</p>
                  <h3>Productos químicos capilares</h3>
                  <p>Coloración y tratamientos capilares.</p>
                  <div className="card-bottom"><a className="text-link" href={chemicalContact ?? '#servicios'} target={chemicalContact ? '_blank' : undefined} rel={chemicalContact ? 'noreferrer' : undefined}>Consultar productos <ArrowUpRight size={15} aria-hidden="true" /></a></div>
                </div>
              </article>
            )}
          </div>
          <dialog ref={serviceDialog} className="gallery-dialog service-dialog" aria-labelledby="service-dialog-title">
              <div className="gallery-dialog-header">
                <h3 id="service-dialog-title">{openService?.name ?? 'Detalle del servicio'}</h3>
                <button type="button" className="studio-button icon-button" aria-label="Cerrar servicio" onClick={() => serviceDialog.current?.close()}><X size={20} aria-hidden="true" /></button>
              </div>
            {openService && <>
              <div className="service-dialog-image">
                <Image src={`/images/services/${openService.slug}.webp?v=2`} alt="" fill sizes="(max-width: 760px) 90vw, 46rem" />
              </div>
              <div className="service-dialog-body">
                <p>{openService.description}</p>
                {openService.diagnosis && <p>Requiere diagnóstico previo.</p>}
                <div className="card-bottom">
                  {openService.price !== undefined && <strong>{priceLabel(openService)}</strong>}
                  <a className="studio-button primary-button" href="#reservas" onClick={() => {
                    setSelection({ slug: openService.slug });
                    serviceDialog.current?.close();
                  }}>Reservar <ArrowUpRight size={16} aria-hidden="true" /></a>
                </div>
              </div>
            </>}
          </dialog>
        </Section>
        <StudioGallery />
        <Section id="reservas" title="Reserva tu cita" description="Elige un servicio y tu horario preferido.">
          <div className="booking-layout">
            <aside className="booking-guide" aria-labelledby="booking-guide-title">
              <h3 id="booking-guide-title">Cómo se confirma tu cita</h3>
              <p>Revisa tu solicitud, envíala por WhatsApp y espera la confirmación.</p>
              <div className="booking-location">
                <h3>Casa del estilista</h3>
                <a className="studio-button outline-button" href={site.homeMapsUrl} target="_blank" rel="noreferrer">
                  Abrir en Google Maps <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </div>
            </aside>
            <BookingForm selection={selection} />
          </div>
        </Section>
      </main>
      <footer className="studio-footer">
        <div className="studio-shell footer-inner">
          <strong>{site.name}</strong>
          <a href="#inicio">Volver arriba ↑</a>
          <details><summary>Privacidad</summary><p>Los datos de la solicitud se usan para preparar tu mensaje. El sitio no guarda los datos del formulario.</p></details>
          <details><summary>Términos de reserva</summary><p>El estudio confirma por WhatsApp la disponibilidad y el precio final.</p></details>
        </div>
      </footer>
      {contact && <a className="whatsapp-float" href={contact} target="_blank" rel="noreferrer" aria-label="Contactar por WhatsApp"><MessageCircle aria-hidden="true" /></a>}
    </>
  );
}
