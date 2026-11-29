'use client';

import Image from 'next/image';
import { Package } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '@/data/studio';
import { whatsappUrl } from '@/lib/studio';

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
    {item.image ? <div className="product-image"><Image src={item.image} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" /></div> : <Package size={25} className="service-icon" aria-hidden="true" />}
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
