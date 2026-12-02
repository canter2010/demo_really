'use client';

import Image from 'next/image';
import { X } from 'lucide-react';
import { useId, useRef } from 'react';
import type { Product } from '@/data/studio';
import { whatsappUrl } from '@/lib/studio';

export function ProductPriceLink({ product, className }: { product: Pick<Product, 'name'>; className: string }) {
  const url = whatsappUrl('Hola, Really Style Studio. Quisiera consultar el precio de ' + product.name + '.');

  return url && (
    <a className={className} href={url} target="_blank" rel="noreferrer" aria-label={'Consultar precio de ' + product.name + ' por WhatsApp'}>
      Consultar precio
    </a>
  );
}

export function ProductPhoto({ src, sizes }: { src: string; sizes: string }) {
  return (
    <Image className="product-photo-foreground" src={src} alt="" fill sizes={sizes} />
  );
}

export function ProductCard({ item }: { item: Product }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <article className="studio-card service-card product-card">
      <button type="button" className="service-photo product-photo" aria-haspopup="dialog" aria-label={`Ver foto de ${item.name}`} onClick={() => dialog.current?.showModal()}>
        <ProductPhoto src={item.image.replace(/-natural\.webp$/, '-recorte.webp')} sizes="(max-width: 374px) 100vw, (max-width: 760px) 50vw, 33vw" />
      </button>
      <div className="service-card-body">
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div className="card-bottom">
          <ProductPriceLink product={item} className="text-link" />
        </div>
      </div>
      <dialog ref={dialog} className="service-dialog product-dialog" aria-labelledby={titleId}>
        <div className="service-dialog-header">
          <h3 id={titleId}>{item.name}</h3>
          <button type="button" className="studio-button icon-button" aria-label="Cerrar producto" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="service-dialog-image product-dialog-image">
          <Image src={item.image} alt="" width={900} height={874} sizes="(max-width: 760px) 90vw, 46rem" />
        </div>
        <div className="service-dialog-body">
          <p>{item.description}</p>
          <div className="card-bottom">
            <ProductPriceLink product={item} className="studio-button primary-button" />
          </div>
        </div>
      </dialog>
    </article>
  );
}
