'use client';

import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y, Autoplay, Keyboard } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { products } from '@/data/studio';
import { ProductPhoto, ProductPriceLink } from '@/components/home/StudioCatalogs';
import 'swiper/css';

const featuredGroups = [
  { slug: 'grupo-2303', image: '/images/products/grupo-2303-natural.webp', name: 'Productos Nishman', description: 'Ceras y pastas para dar textura, volumen y control, con acabados mate o brillantes.' },
  { slug: 'grupo-2295', image: '/images/products/grupo-2295-natural.webp', name: 'Pastas y ceras Nishman con acabado mate', description: 'Pastas y ceras para dar textura y volumen, con fijación flexible o ultra fuerte y acabado mate.' },
  { slug: 'grupo-2300', image: '/images/products/grupo-2300-natural.webp', name: 'Ceras Nishman Aqua Wax 07 y 08', description: 'Ceras a base de agua con fijación fuerte y duradera. La 07 da alto brillo y la 08 deja un acabado mate natural.' },
];

const slides = [...featuredGroups, ...products];

export function AnnouncementCarousel() {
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
