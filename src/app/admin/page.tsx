import Link from 'next/link';
import { CalendarDays, LogOut } from 'lucide-react';
import Image from 'next/image';
import { StudioPhotoInput } from './StudioPhotoInput';
import { redirect } from 'next/navigation';
import { StudioDialog } from '@/components/ui/StudioDialog';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { hasStudioSession, isStudioAdmin, studioSetupAvailable } from '@/lib/studio-auth.server';
import { studioConfig, type Barber, type Promotion } from '@/lib/studio-admin.server';
import type { Product, Service } from '@/data/studio';
import { signOut } from '@/app/acceso/actions';
import { claimAdmin, manageAdminItem, saveAdmin } from './actions';

type Section = 'services' | 'products' | 'barbers' | 'promotions';
type Item = Partial<(Service | Product | Barber | Promotion) & { active: boolean }>;
const weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function Editor({ section, item = {} }: { section: Section; item?: Item }) {
  const service = item as Partial<Service>;
  const promotion = item as Partial<Promotion>;
  return (
    <form action={saveAdmin} className="access-form admin-editor">
      <input type="hidden" name="section" value={section} />
      <input type="hidden" name="slug" value={item.slug ?? ''} />
      <label>Nombre<input name="name" defaultValue={item.name} required maxLength={120} /></label>
      <label>Descripción<textarea name="description" defaultValue={item.description} required maxLength={800} rows={3} /></label>
      {item.image && <Image className="admin-photo-preview" src={item.image} alt="Foto actual" width={140} height={100} />}
      <StudioPhotoInput replace={Boolean(item.image)} />
      <p className="access-note">JPG, PNG, WebP o AVIF. Hasta 12 MB.</p>
      {section === 'barbers' && <label>Gmail del barbero<input name="email" type="email" defaultValue={item.slug ? studioConfig('barberAgendas')[item.slug]?.email : ''} placeholder="barbero@gmail.com" /></label>}
      {section === 'barbers' && <label>Contraseña inicial para una cuenta nueva<input name="initialPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} /></label>}
      {section === 'services' && <div className="admin-fields">
        <label>Categoría<input name="category" defaultValue={service.category ?? 'Corte y barba'} required /></label>
        <label>Duración en minutos<input type="number" name="duration" defaultValue={service.durationMinutes ?? 60} min={5} max={600} required /></label>
        <label>Precio en Bs<input type="number" name="price" defaultValue={service.price} min={0} step=".01" placeholder="Consultar precio" /></label>
        <label className="admin-check"><input type="checkbox" name="diagnosis" defaultChecked={service.diagnosis} /> Requiere diagnóstico</label>
      </div>}
      {section === 'promotions' && <div className="admin-fields">
        <label>Desde (opcional)<input type="date" name="from" defaultValue={promotion.from} /></label>
        <label>Hasta (opcional)<input type="date" name="until" defaultValue={promotion.until} /></label>
      </div>}
      <label className="admin-check"><input type="checkbox" name="active" defaultChecked={item.active ?? true} /> Mostrar en el estudio</label>
      <button className="studio-button primary-button" type="submit">{item.slug ? 'Guardar cambios' : 'Crear'}</button>
    </form>
  );
}

export default async function Administration({ searchParams }: { searchParams: Promise<{ estado?: string; seccion?: string; editar?: string; crear?: string; eliminar?: string }> }) {
  if (!await hasStudioSession()) redirect('/acceso');
  const { estado, seccion, editar, crear, eliminar } = await searchParams;
  if (!await isStudioAdmin()) {
    const setup = studioSetupAvailable();
    return <main className="studio-shell admin-main">
      <Link href="/estudio">← Volver al estudio</Link>
      <section className="studio-card admin-section">
        <h1>Administración</h1>
        {setup ? <form action={claimAdmin} className="access-form admin-editor">
          <p>Usa la clave de configuración local para asignar esta cuenta como administradora.</p>
          {estado === 'clave' && <p role="alert">La clave es incorrecta o la administración ya se configuró.</p>}
          <label>Clave de configuración<input name="setupKey" type="password" required autoComplete="off" /></label>
          <button className="studio-button primary-button" type="submit">Activar administración</button>
        </form> : <p>Esta cuenta no tiene permiso de administración.</p>}
      </section>
    </main>;
  }

  const schedule = studioConfig('schedule');
  const sections = [
    { key: 'barbers', title: 'Barberos', items: studioConfig('barbers') },
    { key: 'promotions', title: 'Anuncios', items: studioConfig('promotions') },
    { key: 'services', title: 'Servicios', items: studioConfig('services') },
    { key: 'products', title: 'Productos', items: studioConfig('products') },
  ] as const;

  const active = sections.find(section => section.key === seccion) ?? (seccion ? undefined : sections[0]);
  const selected = active?.items.find(item => item.slug === editar);
  const deletion = active?.items.find(item => item.slug === eliminar);
  const sectionUrl = '/admin?seccion=' + (active?.key ?? 'schedule');

  const sectionLinks = <>
      <Link href="/admin?seccion=schedule" aria-current={!active ? 'page' : undefined}>Horarios</Link>
      {sections.map(section => <Link key={section.key} href={'/admin?seccion=' + section.key} aria-current={active?.key === section.key ? 'page' : undefined}>{section.title}</Link>)}
  </>;

  return <main className="studio-shell admin-main">
    <header className="admin-toolbar">
      <BrandLogo className="block admin-toolbar-logo" />
      <div className="admin-toolbar-actions">
        <Link className="admin-agenda-link" href="/agenda"><CalendarDays size={16} aria-hidden="true" /> Mi agenda</Link>
        <form action={signOut}>
          <button className="admin-logout" type="submit" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} aria-hidden="true" /></button>
        </form>
      </div>
    </header>
    <h1>Administración</h1>
    <nav className="admin-nav admin-section-tabs" aria-label="Secciones de administración">
      {sectionLinks}
    </nav>
    {estado === 'guardado' && <p role="status">Cambios guardados.</p>}
    {estado === 'datos' && <p role="alert">Revisa los datos y el orden de las fechas u horas.</p>}
    {estado === 'foto' && <p role="alert">No pudimos leer la foto. Elige un archivo JPG, PNG, WebP o AVIF de hasta 12 MB.</p>}
    {estado === 'cuenta' && <p role="alert">Para crear una cuenta nueva, escribe un Gmail válido y una contraseña de al menos 8 caracteres.</p>}
    {!active && <section id="horarios" className="studio-card admin-section">
      <div className="admin-header"><h2>Horarios</h2><Link className="studio-button outline-button" href={sectionUrl + '&editar=horario'}>Editar horario</Link></div>
      <p>Primera cita {schedule.opening} · Última cita {schedule.closing}</p>
      <p>{schedule.closedWeekdays.length} días semanales sin atención · {schedule.closedDates.length} fechas de cierre</p>
      {editar === 'horario' && <StudioDialog title="Editar horario general" closeHref={sectionUrl}>
      <form action={saveAdmin} className="access-form admin-editor">
        <input type="hidden" name="section" value="schedule" />
        <div className="admin-fields">
          <label>Primera cita<input name="opening" type="time" step={1800} defaultValue={schedule.opening} required /></label>
          <label>Última cita<input name="closing" type="time" step={1800} defaultValue={schedule.closing} required /></label>
        </div>
        <fieldset>
          <legend>Días sin atención</legend>
          <div className="admin-weekdays">{weekdays.map((day, index) => <label className="admin-check" key={day}><input type="checkbox" name="closedWeekdays" value={index} defaultChecked={schedule.closedWeekdays.includes(index)} />{day}</label>)}</div>
        </fieldset>
        <label>Fechas de cierre adicionales<textarea name="closedDates" rows={2} defaultValue={schedule.closedDates.join('\n')} placeholder="Una fecha por línea, AAAA-MM-DD" /></label>
        <button className="studio-button primary-button" type="submit">Guardar horario</button>
      </form>
      </StudioDialog>}
    </section>}
    {active && <section id={active.key} className="studio-card admin-section">
      <div className="admin-header">
        <h2>{active.title}</h2>
        <Link className="studio-button primary-button" href={sectionUrl + '&crear=1'}>Crear</Link>
      </div>
      {(crear || selected) && <StudioDialog title={selected ? 'Editar ' + selected.name : 'Nuevo registro'} closeHref={sectionUrl}>
        <Editor key={selected?.slug ?? 'new'} section={active.key} item={selected} />
      </StudioDialog>}
      {deletion && <StudioDialog title="Eliminar registro" closeHref={sectionUrl}>
        <p>¿Eliminar «{deletion.name}»? Las reservas existentes se conservan.</p>
        <div className="admin-nav">
          <ItemAction section={active.key} slug={deletion.slug} operation="delete" label="Confirmar eliminación" />
          <Link href={sectionUrl}>Cancelar</Link>
        </div>
      </StudioDialog>}
      {active.items.length === 0 && <p>Aún no hay registros.</p>}
      <ul className="admin-list">
        {active.items.map(item => <li key={item.slug}>
          <div><strong>{item.name}</strong><span>{item.active ? 'Activo' : 'Desactivado'}</span></div>
          <div className="admin-nav">
            <Link href={sectionUrl + '&editar=' + encodeURIComponent(item.slug)}>Editar</Link>
            <ItemAction section={active.key} slug={item.slug} operation={item.active ? 'deactivate' : 'activate'} label={item.active ? 'Desactivar' : 'Activar'} />
            <Link href={sectionUrl + '&eliminar=' + encodeURIComponent(item.slug)}>Eliminar</Link>
          </div>
        </li>)}
      </ul>
    </section>}
  </main>;
}

function ItemAction({ section, slug, operation, label }: { section: Section; slug: string; operation: string; label: string }) {
  return <form action={manageAdminItem}>
    <input type="hidden" name="section" value={section} />
    <input type="hidden" name="slug" value={slug} />
    <input type="hidden" name="operation" value={operation} />
    <button className="studio-button outline-button" type="submit">{label}</button>
  </form>;
}
