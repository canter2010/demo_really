'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y, Autoplay, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { announcements, services } from '@/data/studio';
import { priceLabel } from '@/lib/studio';
import 'swiper/css';
import 'swiper/css/navigation';

export function AnnouncementCarousel({ onSelectService, onSelectProducts }: { onSelectService: (slug: string) => void; onSelectProducts: () => void }) {
  const swiperApi = useRef<SwiperInstance>(null);
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(preference.matches);
      const autoplay = swiperApi.current?.autoplay;
      if (preference.matches) autoplay?.stop();
      else autoplay?.start();
    };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  const slides = announcements.filter((item) => item.active)
    .sort((first, second) => second.priority - first.priority);
  if (!slides.length) return null;

  return (
    <div
      className="announcement-carousel"
      onFocusCapture={() => swiperApi.current?.autoplay.pause()}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) swiperApi.current?.autoplay.resume();
      }}
    >
      <Swiper
        aria-label="Carrusel de anuncios"
        className="studio-slider"
        modules={[A11y, Autoplay, Navigation]}
        onSwiper={(swiper) => {
          swiperApi.current = swiper;
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) swiper.autoplay.stop();
        }}
        autoplay={{ delay: 5000, pauseOnMouseEnter: true, disableOnInteraction: true }}
        rewind
        navigation
        a11y={{ prevSlideMessage: 'Anuncio anterior', nextSlideMessage: 'Siguiente anuncio' }}
        speed={reducedMotion ? 0 : 420}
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
    </div>
  );
}
