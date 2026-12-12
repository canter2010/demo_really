'use client';

import { useState, useTransition } from 'react';
import { ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { studioDate } from '@/lib/studio-date';
import { authenticate } from '@/app/auth';

export function AuthForm({ signup, booking }: { signup: boolean; booking: boolean }) {
  const [visible, setVisible] = useState(false);
  const [showRepeat, setShowRepeat] = useState(false);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  return (
    <form className="entry-form" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      if (signup && form.get('password') !== form.get('confirmPassword')) {
        setError('Las contraseñas no coinciden. Vuelve a escribirlas.');
        event.currentTarget.querySelector<HTMLInputElement>('#repeat-password')?.focus();
        return;
      }
      setError('');
      startTransition(async () => {
        try {
          setError(await authenticate(signup, form, booking));
        } catch {
          setError('Comprueba tu conexión e inténtalo de nuevo.');
        }
      });
    }}>
      <label>Nombre
        <input name="username" autoComplete={signup ? 'name' : 'username'} minLength={signup ? 4 : 1}
          placeholder="Tu nombre completo" required />
      </label>
      {signup && <>
        <div className="entry-pair">
          <label>Fecha de nacimiento<input name="fechaNacimiento" type="date" autoComplete="bday" max={studioDate()} required /></label>
          <label>Teléfono<input name="telefono" type="tel" pattern="[0-9]+" title="Solo números" autoComplete="tel" required /></label>
        </div>
        <label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>
      </>}
      <div className="entry-password">
        <label>Contraseña<input name="password" type={visible ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : 1} placeholder={signup ? 'Mínimo 8 caracteres' : 'Tu contraseña'} required /></label>
        <button type="button" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {signup && (
        <div className="entry-password">
          <label>Confirmar contraseña
            <input id="repeat-password" name="confirmPassword" type={showRepeat ? 'text' : 'password'}
              autoComplete="new-password" minLength={8} placeholder="Repite tu contraseña" required
              onChange={() => setError('')} />
          </label>
          <button type="button" aria-label={showRepeat ? 'Ocultar confirmación' : 'Mostrar confirmación'}
            onClick={() => setShowRepeat(!showRepeat)}>
            {showRepeat ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="entry-action" disabled={pending}>
        {pending ? 'Un momento…' : signup ? 'Crear cuenta' : 'Iniciar sesión'} <ArrowUpRight />
      </button>
    </form>
  );
}
