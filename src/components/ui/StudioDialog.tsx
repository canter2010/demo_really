'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

export function StudioDialog({ title, closeHref, children }: { title: string; closeHref: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const router = useRouter();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);

  return <dialog ref={dialog} className="studio-action-dialog" aria-labelledby={titleId} onCancel={event => {
    event.preventDefault();
    router.replace(closeHref, { scroll: false });
  }}>
    <header className="admin-header studio-action-dialog-header">
      <h2 id={titleId}>{title}</h2>
      <Link className="admin-logout" href={closeHref} replace scroll={false} aria-label="Cerrar ventana">
        <X size={20} aria-hidden="true" />
      </Link>
    </header>
    {children}
  </dialog>;
}
