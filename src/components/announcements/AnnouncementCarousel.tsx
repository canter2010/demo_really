'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y, Autoplay, Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { announcements, services } from '@/data/studio';
import { priceLabel } from '@/lib/studio';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

export function AnnouncementCarousel({ onSelectService, onSelectProducts }: { onSelectService: (slug: string) => void; onSelectProducts: () => void }) {
  const swiperApi = useRef<SwiperInstance>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPaused(preference.matches);
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const autoplay = swiperApi.current?.autoplay;
    if (paused) autoplay?.stop();
    else autoplay?.start();
  }, [paused]);

  const slides = announcements.filter((item) => item.active)
    .sort((first, second) => second.priority - first.priority);
  if (!slides.length) return null;

  return (
    <div className="announcement-carousel">
      <Swiper
        aria-label="Carrusel de anuncios"
        className="studio-slider"
        modules={[A11y, Autoplay, Navigation, Pagination]}
        onSwiper={(swiper) => { swiperApi.current = swiper; if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) swiper.autoplay.stop(); }}
        autoplay={{ delay: 6000, disableOnInteraction: false, pauseOnMouseEnter: true, waitForTransition: false }}
        rewind
        navigation
        pagination={{ clickable: true }}
        a11y={{ prevSlideMessage: 'Anuncio anterior', nextSlideMessage: 'Siguiente anuncio', paginationBulletMessage: 'Ir al anuncio {{index}}' }}
        speed={0}
      >
        {slides.map((item) => {
          const service = services.find(({ slug }) => slug === item.serviceSlug);
          const href = service ? '#reservas' : '#servicios';
          const select = service ? () => onSelectService(service.slug) : onSelectProducts;

          return (
            <SwiperSlide key={item.id}>
              <article className="announcement-slide">
                <div className="announcement-art">
                  <Image src={item.image} alt="" fill sizes="(max-width: 510px) 100vw, 50vw" />
                </div>
                <div className="announcement-copy">
                  <h3 className="font-display text-2xl sm:text-4xl">{item.title}</h3>
                  {service?.price !== undefined && <p><strong>{priceLabel(service)}</strong>{service.diagnosis && ' · Diagnóstico previo'}</p>}
                  <p>{item.description}</p>
                  <a href={href} onClick={select} className="studio-button primary-button">{service ? 'Reservar cita' : 'Ver productos'}</a>
                </div>
              </article>
            </SwiperSlide>
          );
        })}
      </Swiper>
      <button type="button" className="text-link announcement-playback" onClick={() => setPaused((value) => !value)}>
        {paused ? 'Reproducir anuncios' : 'Pausar anuncios'}
      </button>
    </div>
  );
}
