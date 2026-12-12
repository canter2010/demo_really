'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y, Autoplay } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

export const slides = [
  { file: 'estudio-amplio-07', label: 'Estación de barbería con un corte terminado', position: 'right center' },
  { file: 'estudio-ajuste-04', label: 'Degradado visto desde atrás dentro de la barbería', position: '42% 47%' },
  { file: 'estudio-rostro-08', label: 'Acabado con textura y degradado lateral', position: '54% 42%' },
  { file: 'estudio-perfil-lateral', label: 'Corte con movimiento visto de perfil', position: 'center 39%' },
  { file: 'estudio-ajuste-10', label: 'Corte con diseño en el lateral', position: '42% 48%' },
  { file: 'estudio-degradado-nuca-original', label: 'Degradado en la nuca visto desde atrás', position: '43% 53%', original: true },
] as const;

export function StudioHeroCarousel() {
  const api = useRef<SwiperInstance>(null);
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReduced(preference.matches);
      if (preference.matches) api.current?.autoplay.stop();
      else api.current?.autoplay.start();
    };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  return (
    <figure
      className="hero-picture studio-photo-carousel"
      role="region"
      aria-label="Fotos de Really Style Studio"
      aria-keyshortcuts="ArrowLeft ArrowRight"
      tabIndex={0}
      onFocus={() => api.current?.autoplay.stop()}
      onBlur={() => { if (!reduced) api.current?.autoplay.start(); }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          if (event.key === 'ArrowLeft') api.current?.slidePrev();
          else api.current?.slideNext();
        }
      }}
    >
      <Swiper
        modules={[A11y, Autoplay]}
        className="studio-photo-swiper"
        loop
        speed={reduced ? 0 : 450}
        autoplay={{ delay: 5500, disableOnInteraction: false, pauseOnMouseEnter: true, waitForTransition: false }}
        onSwiper={(swiper) => {
          api.current = swiper;
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) swiper.autoplay.stop();
        }}
      >

        {slides.map((photo, index) => {
          const original = 'original' in photo;
          return (
            <SwiperSlide key={photo.file}>
              <div className="studio-photo-cell" data-photo={photo.file}>
                <Image
                  src={`/images/studio/${photo.file}.${original ? 'png' : 'webp'}`}
                  unoptimized={original}
                  alt={photo.label}
                  fill
                  sizes="(max-width: 760px) 100vw, 52vw"
                  preload={index === 0}
                  style={{ objectPosition: photo.position }}
                />
              </div>
            </SwiperSlide>
          );
        })}
      </Swiper>
    </figure>
  );
}
