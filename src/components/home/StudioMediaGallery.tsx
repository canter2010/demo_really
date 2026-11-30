'use client';

import Image from 'next/image';
import { Play, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Section } from '@/components/ui/Section';

type Media = { title: string; image: string; video?: string };
const media: readonly Media[] = [
  { title: 'Degradado lateral', image: '/images/studio/degradado-lateral.webp' },
  { title: 'Corte con textura', image: '/images/studio/corte-con-textura.webp' },
  { title: 'Detalle del degradado', image: '/images/studio/detalle-de-degradado.webp' },
  { title: 'Acabado rizado', image: '/images/studio/acabado-rizado.webp' },
  { title: 'Corte en video', image: '/images/studio/video-corte.webp', video: '/images/studio/video-corte.mp4' },
  { title: 'Preparación de una ondulación', image: '/images/studio/video-ondulacion.webp', video: '/images/studio/video-ondulacion.mp4' },
];

export function StudioMediaGallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Media>();

  return (
    <Section id="galeria" title="Galería">
      <div className="studio-media-grid">
        {media.map((item) => (
          <button key={item.title} type="button" className="studio-media-tile" aria-haspopup="dialog" onClick={() => {
            setSelected(item);
            dialog.current?.showModal();
          }}>
            <span className="studio-media-thumbnail">
              <Image src={item.image} alt="" fill sizes="(max-width: 640px) 50vw, 20vw" />
              {item.video && <span className="studio-media-play"><Play size={16} aria-hidden="true" /></span>}
            </span>
            <span>{item.title}</span>
          </button>
        ))}
      </div>
      <dialog ref={dialog} className="service-dialog studio-media-dialog" aria-labelledby="studio-media-title" onClose={() => setSelected(undefined)}>
        <div className="service-dialog-header">
          <h3 id="studio-media-title">{selected?.title ?? 'Galería'}</h3>
          <button type="button" className="studio-button icon-button" aria-label="Cerrar galería" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {selected?.video ? (
          <video controls playsInline preload="metadata" poster={selected.image} src={selected.video} aria-label={selected.title} />
        ) : selected && (
          <div className="studio-media-full"><Image src={selected.image} alt={selected.title} fill sizes="90vw" /></div>
        )}
      </dialog>
    </Section>
  );
}
