'use client';

import Image from 'next/image';

import { useState } from 'react';
import type { Swiper as Instance } from 'swiper';
import { A11y, Autoplay, EffectFade } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { products, services } from '@/data/studio';
import 'swiper/css';
import 'swiper/css/effect-fade';

const categories = [
  {
    slug: 'corte-y-barba', title: 'Corte', accent: 'y barba',
    description: 'Adaptamos el corte a la forma de tu rostro y a la textura de tu cabello. Si llevas barba, la recortamos y definimos los contornos.',
  },
  {
    slug: 'mechas', title: 'Textura', accent: 'y color',
    description: 'Creamos ondas para dar movimiento, aclaramos mechones para iluminar tu cabello o cambiamos el tono con una coloración completa.',
  },
  {
    slug: 'limpieza-facial', title: 'Cuidado', accent: 'personal',
    description: 'Ofrecemos limpieza facial profunda para retirar impurezas e hidratación capilar para suavizar el cabello y facilitar el peinado.',
  },
];
function useCarousel() {

  const [index, setIndex] = useState(0);
  return {
    index,
    props: {
      modules: [A11y],
      loop: true,
      spaceBetween: 16,
      speed: 520,
      grabCursor: true,
      onBeforeInit(instance: Instance) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          instance.params.speed = 0;
          if (instance.params.autoplay) instance.params.autoplay.enabled = false;
        }
      },

      onRealIndexChange(instance: Instance) { setIndex(instance.realIndex); },
    },

  };
}

export function StudioShowcase() {
  const gallery = useCarousel();
  return (
    <section className="feature" id="servicios" aria-label="Servicios del estudio">
      <div className="feature-nav">
        <span className="eyeline">Nuestros servicios　0{gallery.index + 1} / 0{categories.length}</span>

      </div>
      <Swiper
        {...gallery.props}
        modules={[A11y, Autoplay, EffectFade]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={850}
        autoplay={{ delay: 6000, disableOnInteraction: false }}
      >
        {categories.map(({ slug, title, accent, description }) => {
          const service = services.find(item => item.slug === slug);
          return (
            <SwiperSlide key={slug}>
              <article>
                <div className="feature-intro">
                  <h2>{title}{" "}<em>{accent}</em></h2>
                  <p>{description}</p>
                </div>
                <div className="feature-photo">
                  {service?.image && <Image src={service.image} alt={service.name} fill sizes="(max-width: 760px) 86vw, 560px" />}
                </div>
              </article>
            </SwiperSlide>
          );
        })}
      </Swiper>
    </section>
  );
}

export function ProductShelf() {
  const gallery = useCarousel();
  return (
    <section className="shelf" id="productos">
      <div className="feature-nav">
        <div><span className="eyeline">Productos</span><h2>El toque <em>final</em></h2></div>

      </div>
      <Swiper
        className="shelf-track"
        {...gallery.props}
        modules={[A11y, Autoplay]}
        autoplay={{ delay: 3000, disableOnInteraction: false }}
        speed={800}
        slidesPerView={2}
        spaceBetween={10}
        breakpoints={{
          600: { slidesPerView: 3, spaceBetween: 14 },
          950: { slidesPerView: 4, spaceBetween: 18 },
        }}
      >
        {products.map(product => (
          <SwiperSlide key={product.slug}>
            <article>
              <Image src={product.image} alt="" width={400} height={400} sizes="(max-width: 599px) 46vw, (max-width: 949px) 31vw, 290px" />
              <h3>{product.name}</h3>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
