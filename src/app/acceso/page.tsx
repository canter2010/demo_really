import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { boliviaDate } from '@/lib/studio';
import { studioDestination } from '@/lib/studio-admin.server';
import { hasStudioSession } from '@/lib/studio-auth.server';
import { signIn, signUp } from './actions';

const messages: Record<string, string> = {
  credentials: 'Revisa tu correo Gmail y tu contraseña.',
  fields: 'Revisa los datos. Usa un correo Gmail, un teléfono válido y una contraseña de al menos 8 caracteres.',
  duplicate: 'Ya hay una cuenta con ese correo. Inicia sesión con el método que usaste al crearla.',
  google: 'Google no pudo verificar el acceso. Puedes entrar con tu correo y contraseña.',
};

export default async function Access({ searchParams }: { searchParams: Promise<{ modo?: string; error?: string }> }) {
  if (await hasStudioSession()) redirect(await studioDestination());
  const { modo, error } = await searchParams;
  const register = modo === 'registro';
  const googleReady = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <main className="access-page">
      <div className="studio-shell access-layout">
        <aside className="access-photo" aria-label="Really Style Studio">
          <Image src="/images/studio/estudio-rostro-08.webp" alt="Corte con textura y degradado lateral" fill sizes="(max-width: 700px) 100vw, 44vw" priority />
          <div className="access-brand">
            <Link href="/" aria-label="Volver a la portada"><BrandLogo className="block w-32" /></Link>
            <Link href="/" className="access-back">← Volver al inicio</Link>
          </div>
        </aside>
        <section className="studio-card access-card" aria-labelledby="access-title">
          <div className="access-tabs">
            <Link href="/acceso" aria-current={!register ? 'page' : undefined}>Iniciar sesión</Link>
            <Link href="/acceso?modo=registro" aria-current={register ? 'page' : undefined}>Registrarse</Link>
          </div>
          <h1 id="access-title">{register ? 'Crea tu cuenta' : 'Inicia sesión'}</h1>
          {error && Object.hasOwn(messages, error) && <p className="field-error" role="alert">{messages[error]}</p>}
          <form className="access-form" action={register ? signUp : signIn}>
            {register && <label>Nombre completo<input name="name" autoComplete="name" required maxLength={100} /></label>}
            <label>Correo Gmail<input name="email" type="email" autoComplete="email" placeholder="nombre@gmail.com" required maxLength={254} /></label>
            {register && <>
              <label>Teléfono<input name="phone" type="tel" autoComplete="tel" required maxLength={24} /></label>
              <label>Fecha de cumpleaños<input name="birthday" type="date" autoComplete="bday" max={boliviaDate()} required /></label>
            </>}
            <label>Contraseña<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={8} maxLength={128} required /></label>
            <button className="studio-button primary-button" type="submit">{register ? 'Crear cuenta' : 'Entrar'}</button>
          </form>
          {googleReady
            ? <a className="studio-button outline-button" href="/api/acceso/google">Continuar con Google</a>
            : <><button className="studio-button outline-button" type="button" disabled>Continuar con Google</button><p className="access-note">Google no está disponible por ahora.</p></>}
        </section>
      </div>
    </main>
  );
}
