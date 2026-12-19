'use client';

import { useState, type ChangeEvent } from 'react';

const supported = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const maximum = 12 * 1024 * 1024;

export function StudioPhotoInput({ replace }: { replace: boolean }) {
  const [filename, setFilename] = useState('');
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.setCustomValidity('');
    setFilename(file?.name ?? '');
    setMessage('');
    setFailed(false);
    if (!file || (supported.has(file.type) && file.size <= maximum)) return;

    input.setCustomValidity('Espera a que se prepare la foto.');
    setMessage('Preparando foto…');
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
        canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No se pudo preparar la foto.');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const converted = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .88));
        if (input.files?.[0] !== file) return;
        if (!converted || converted.size > maximum) throw new Error('No se pudo reducir la foto.');
        const files = new DataTransfer();
        files.items.add(new File([converted], 'foto.jpg', { type: 'image/jpeg' }));
        input.files = files.files;
        input.setCustomValidity('');
        setMessage('Foto lista para guardar.');
      } finally {
        bitmap.close();
      }
    } catch {
      if (input.files?.[0] !== file) return;
      const error = 'No se pudo preparar esta foto. Elige una JPG, PNG, WebP o AVIF de hasta 12 MB.';
      input.setCustomValidity(error);
      setMessage(error);
      setFailed(true);
    }
  }

  return <div>
    <label className="admin-photo-picker">
      <span className="admin-photo-picker-label">{replace ? 'Cambiar foto' : 'Elegir foto'}</span>
      <span className="admin-photo-picker-name" aria-live="polite">{filename || 'Selecciona una imagen'}</span>
      <input aria-label={replace ? 'Cambiar foto' : 'Elegir foto'} name="photo" type="file" accept="image/*" onChange={choose} />
    </label>
    {message && <p className="access-note" role={failed ? 'alert' : 'status'}>{message}</p>}
  </div>;
}
