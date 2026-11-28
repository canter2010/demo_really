'use client';

import Image from 'next/image';
import { ArrowLeft, ArrowRight, Package, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Section } from '@/components/ui/Section';
import { gallery, type Product } from '@/data/studio';
import { whatsappUrl } from '@/lib/studio';

const galleryCategories = ['Todas', ...new Set(gallery.map(({ category }) => category))];

export function StudioGallery() {
  const [galleryCategory, setGalleryCategory] = useState('Todas');
  const [photo, setPhoto] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const visibleGallery = gallery.filter((item) => galleryCategory === 'Todas' || item.category === galleryCategory);
  const active = visibleGallery[photo];

  return (
      <Section id="galeria" title="Galería" description="Inspiración para tu próximo estilo.">
        <div className="filters" aria-label="Categorías de galería">
          {galleryCategories.map((item) => <button type="button" key={item} className="filter-button" aria-pressed={galleryCategory === item} onClick={() => setGalleryCategory(item)}>{item}</button>)}
        </div>
        <div className="gallery-grid">
          {visibleGallery.map((item, index) => <button type="button" className="gallery-tile" key={item.title} onClick={() => { setPhoto(index); dialog.current?.showModal(); }}>
            <span className="gallery-image"><Image src={item.image} alt="" fill sizes="(max-width: 640px) 100vw, 50vw" style={{ objectPosition: item.position }} /></span>
            <span>{item.title} <span aria-hidden="true">↗</span></span>
          </button>)}
        </div>
        {!visibleGallery.length && <p role="status">Todavía no hay fotografías en esta categoría.</p>}
        <dialog ref={dialog} className="gallery-dialog" aria-labelledby="gallery-dialog-title">
          <div className="gallery-dialog-header">
            <h3 id="gallery-dialog-title">{active?.title ?? 'Imagen de galería'}</h3>
            <button type="button" className="studio-button icon-button" aria-label="Cerrar galería" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button>
          </div>
          {active && <div className={active.before ? 'gallery-grid' : undefined}>
            {active.before && <figure><div className="gallery-full"><Image src={active.before} alt={'Antes: ' + active.title} fill sizes="45vw" /></div><figcaption>Antes</figcaption></figure>}
            <figure><div className="gallery-full"><Image src={active.image} alt={active.title} fill sizes={active.before ? '45vw' : '90vw'} /></div>{active.before && <figcaption>Después</figcaption>}</figure>
          </div>}
          {visibleGallery.length > 1 && <div className="gallery-controls">
            <button type="button" className="studio-button icon-button" aria-label="Imagen anterior" onClick={() => setPhoto((photo + visibleGallery.length - 1) % visibleGallery.length)}><ArrowLeft aria-hidden="true" /></button>
            <button type="button" className="studio-button icon-button" aria-label="Siguiente imagen" onClick={() => setPhoto((photo + 1) % visibleGallery.length)}><ArrowRight aria-hidden="true" /></button>
          </div>}
        </dialog>
      </Section>
  );
}

export function ProductCard({ item }: { item: Product }) {
  const price = item.salePrice ?? item.price;
  const [quantity, setQuantity] = useState('1');
  const validQuantity = Number.isSafeInteger(Number(quantity)) && Number(quantity) > 0;
  const url = validQuantity ? whatsappUrl([
    'Hola, Really Style Studio. Quisiera consultar por un producto.',
    `${item.demo ? 'Producto de referencia' : 'Producto'}: ${item.name}`,
    `Cantidad: ${quantity}`,
    price !== undefined && `Precio publicado: ${price} Bs`,
    '¿Podrían confirmar si tienen un producto similar, su precio y disponibilidad?',
  ].filter(Boolean).join('\n')) : undefined;

  return <article className="studio-card product-card">
    {item.image ? <div className="gallery-image"><Image src={item.image} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" /></div> : <Package size={25} className="service-icon" aria-hidden="true" />}
    <p className="eyebrow">{item.category}{item.demo && ' · Demostración'}</p>
    <h3>{item.name}</h3>
    <p>{price === undefined ? 'Precio por confirmar' : <>{item.salePrice !== undefined && item.price !== undefined && <><s>{item.price} Bs</s>{' '}</>}<strong>{price} Bs</strong></>}</p>
    {item.available !== undefined && <p>{item.available ? 'Disponibilidad sujeta a confirmación' : 'Actualmente no disponible'}</p>}
    {item.brand && <p>{item.brand}</p>}
    <details><summary>Elegir cantidad</summary>
      <p>{item.description}</p>
      <label>Cantidad<input type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
      {!validQuantity && <p className="field-error">Ingresa una cantidad entera mayor que cero.</p>}
    </details>
    {url && <a className="text-link" href={url} target="_blank" rel="noreferrer">Consultar por WhatsApp</a>}
    {!whatsappUrl('Consulta') && <p>WhatsApp pendiente de configuración.</p>}
  </article>;
}
