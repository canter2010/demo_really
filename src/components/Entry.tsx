'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { UserRound, X } from 'lucide-react';
import { AuthForm } from './AuthForm';

export function Entry() {
  const dialog = useRef<HTMLDialogElement>(null);
  const query = useSearchParams();
  const booking = query.get('turno') === '1';
  const mode = query.get('auth');
  const signup = mode === 'register';
  const open = signup || mode === 'login';

  function changeMode(next?: 'login' | 'register') {
    const url = new URL(window.location.href);
    url.searchParams.delete('created');
    if (next) url.searchParams.set('auth', next);
    else {
      url.searchParams.delete('auth');
      url.searchParams.delete('turno');
    }
    window.history.replaceState(null, '', url);
  }

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  useEffect(() => {
    const panel = dialog.current;
    const viewport = window.visualViewport;
    if (!open || !panel || !viewport) return;
    const fit = () => {
      panel.style.setProperty('--visible-height', viewport.height + 'px');
      panel.style.setProperty('--visible-top', viewport.offsetTop + 'px');
      panel.toggleAttribute('data-compact', viewport.height < 550);
    };
    fit();
    const resize = () => {
      fit();
      if (document.activeElement instanceof HTMLInputElement && panel.contains(document.activeElement)) {
        document.activeElement.scrollIntoView({ block: 'nearest' });
      }
    };
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', fit);
    };
  }, [open]);

  return (
    <>
      <button className="account-login" aria-label="Iniciar sesión" aria-haspopup="dialog" onClick={() => changeMode('login')}>
        <UserRound size={18} /><span>Iniciar sesión</span>
      </button>
      <dialog ref={dialog} className="entry" aria-labelledby="access-title"
        onCancel={() => changeMode()}
        onClick={event => { if (event.target === event.currentTarget) changeMode(); }}>
        {open && <div className="entry-layout" data-signup={signup} key={mode}>
          <div className="entry-content">
            <div className="entry-heading">
              <h2 id="access-title">{signup ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
              <button aria-label="Cerrar" onClick={() => changeMode()}><X /></button>
            </div>
            <div className="entry-fields">
            {!signup && query.get('created') === '1' && <p role="status">Cuenta creada. Inicia sesión para continuar.</p>}
            {booking && <p className="booking-note">Para reservar tu turno, inicia sesión o crea una cuenta.</p>}
            <AuthForm signup={signup} booking={booking} />
            </div>
          </div>
          <aside className="entry-switch" data-signup={signup}>
            <p>{signup ? '¿Ya tienes cuenta?' : '¿Nuevo en Really?'}</p>
            <button onClick={() => changeMode(signup ? 'login' : 'register')}>{signup ? 'Iniciar sesión' : 'Registrarse'}</button>
          </aside>
        </div>}
      </dialog>
    </>
  );
}
