'use client';

import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

const photos = [
  { file: 'estudio-ajuste-04.webp', alt: 'Degradado visto desde atrás', position: '43% 48%' },
  { file: 'estudio-rostro-08.webp', alt: 'Corte con textura y degradado lateral', position: '56% 35%' },
  { file: 'estudio-amplio-07.webp', alt: 'Cliente frente a la estación de barbería', position: 'right 45%' },
  { file: 'estudio-perfil-lateral.webp', alt: 'Corte con movimiento visto de perfil', position: 'center 39%' },
  { file: 'estudio-ajuste-10.webp', alt: 'Corte con diseño lateral', position: '48% 45%' },
];

export function PortfolioCarousel() {
  const [active, setActive] = useState(1);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setActive(index => (index + 1) % photos.length), 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <div className="portfolio-carousel" role="region" aria-label="Fotos de cortes"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}>
      <div className="portfolio-frames">
        {[-1, 0, 1].map(offset => {
          const photo = photos[(active + offset + photos.length) % photos.length];
          return <figure key={offset}>
            <Image src={'/images/studio/' + photo.file} alt={photo.alt} fill style={{ objectPosition: photo.position }}
              sizes={offset === 0 ? '(max-width: 700px) 52vw, 46vw' : '24vw'}
              loading={offset === 0 ? 'eager' : 'lazy'} />
          </figure>;
        })}
      </div>
      <button type="button" className="studio-button icon-button portfolio-prev" aria-label="Foto anterior"
        onClick={() => setActive(index => (index - 1 + photos.length) % photos.length)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <button type="button" className="studio-button icon-button portfolio-next" aria-label="Foto siguiente"
        onClick={() => setActive(index => (index + 1) % photos.length)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
  );
}
