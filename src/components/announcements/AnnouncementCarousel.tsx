'use client';

import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y, Autoplay, Keyboard } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Product } from '@/data/studio';
import type { Promotion } from '@/lib/studio-admin.server';
import { ProductPhoto, ProductPriceLink } from '@/components/home/StudioCatalogs';
import 'swiper/css';



export function AnnouncementCarousel({ products, promotions }: { products: Product[]; promotions: Promotion[] }) {
  const slides = [...promotions, ...products];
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
        modules={[A11y, Autoplay, Keyboard]}
        onSwiper={(swiper) => {
          swiperApi.current = swiper;
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) swiper.autoplay.stop();
        }}
        autoplay={{ delay: 5000, pauseOnMouseEnter: true, disableOnInteraction: false }}
        rewind
        keyboard={{ enabled: true, onlyInViewport: true }}
        speed={reducedMotion ? 0 : 420}
      >
        {slides.map((item) => (
          <SwiperSlide key={item.slug}>
            <article className="announcement-slide">
              <div className="announcement-art">
                <ProductPhoto src={item.image} sizes="(max-width: 510px) 100vw, 50vw" />
              </div>
              <div className="announcement-copy">
                <h3 className="font-display text-2xl sm:text-4xl">{item.name}</h3>
                <p>{item.description}</p>
                <ProductPriceLink product={item} className="studio-button primary-button" />
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
