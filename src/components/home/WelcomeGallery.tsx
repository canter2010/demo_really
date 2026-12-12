'use client';

import Image from 'next/image';
import { A11y, Autoplay } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

const looks = [
  ['ajuste-04.webp', 'Degradado clásico', '55% 57%'],
  ['rostro-08.webp', 'Degradado con textura', '50% 43%'],
  ['amplio-07.webp', 'Perfil en el estudio', '100% 50%'],
  ['01.webp', 'Volumen y perfil', '48% 50%'],
  ['09.webp', 'Rizos definidos', '50% 50%'],
  ['ajuste-10.webp', 'Diseño lateral', '50% 35%'],
  ['perfil-lateral.webp', 'Ondas naturales', '50% 40%'],
].map(([file, title, position]) => ({ src: '/images/studio/estudio-' + file, title, position }));

export function WelcomeGallery() {
  return (
    <section className="lookbook" aria-label="Cortes del estudio">
      <Swiper
        modules={[A11y, Autoplay]}
        initialSlide={1}
        centeredSlides
        grabCursor
        loop
        speed={520}
        autoplay={{ delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }}
        slidesPerView={1.45}
        breakpoints={{ 600: { slidesPerView: 2.12 } }}
        spaceBetween={8}
        onBeforeInit={instance => {
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            instance.params.speed = 0;
            if (instance.params.autoplay) instance.params.autoplay.enabled = false;
          }
        }}
      >
        {looks.map(({ src, title, position }, index) => (
          <SwiperSlide key={src}>
            <div className="portrait">
              <Image src={src} alt={title} fill sizes="(max-width: 600px) 72vw, 530px"
                preload={index < 3} style={{ objectPosition: position }} />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
