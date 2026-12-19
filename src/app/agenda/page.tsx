import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CalendarDays, Clock3, Settings2 } from 'lucide-react';
import { StudioDialog } from '@/components/ui/StudioDialog';
import { BarberAgendaForm } from '@/app/admin/BarberAgendaForm';
import { signOut } from '@/app/acceso/actions';
import { isStudioAdmin, studioAccountId } from '@/lib/studio-auth.server';
import { barberForAccount } from '@/lib/studio-admin.server';
import { listBarberAppointments } from '@/lib/appointment-slots.server';
import { site } from '@/config/site';
import { cancelAppointment } from './actions';
import { agendaClock } from './clock';

const appointmentDate = new Intl.DateTimeFormat('es-BO', { dateStyle: 'full', timeZone: 'UTC' });
const recordedDate = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short', timeZone: site.timeZone });

export default async function MyAgenda({ searchParams }: {
  searchParams: Promise<{ estado?: string; vista?: string; cancelar?: string; accion?: string; pausa?: string }>;
}) {
  const account = await studioAccountId();
  if (!account) redirect('/acceso');
  const admin = await isStudioAdmin();
  const barber = barberForAccount(account);
  if (!admin && !barber) redirect('/estudio');
  const { estado, vista, cancelar, accion, pausa } = await searchParams;
  const settings = vista === 'horarios';
  const history = vista === 'historial';
  const now = agendaClock();
  const appointments = barber && !settings ? listBarberAppointments(barber.slug, history ? '' : now)
    .filter(item => history ? item.start < now || item.cancelled : !item.cancelled) : [];
  if (history) appointments.reverse();

  return <main className="studio-shell admin-main agenda-main">
    <header className="admin-header">
      {admin && <Link href="/admin">← Administración</Link>}
      <form action={signOut}><button className="studio-button outline-button" type="submit">Cerrar sesión</button></form>
    </header>
    <div className="agenda-title">
      <span><CalendarDays aria-hidden="true" /></span>
      <div><h1>Mi agenda</h1>{barber && <p>{barber.name}</p>}</div>
    </div>
    {barber ? <>
      <nav className="admin-nav" aria-label="Vistas de la agenda">
        <Link href="/agenda" aria-current={!history && !settings ? 'page' : undefined}>Próximas citas</Link>
        <Link href="/agenda?vista=historial" aria-current={history ? 'page' : undefined}>Historial</Link>
        <Link href="/agenda?vista=horarios" aria-current={settings ? 'page' : undefined}><Settings2 size={16} aria-hidden="true" /> Horarios y pausas</Link>
      </nav>
      {estado === 'guardado' && <p role="status">Cambios guardados.</p>}
      {estado === 'datos' && <p role="alert">Revisa el orden y el formato de las horas.</p>}
      {estado === 'cancelada' && <p role="status">Cita cancelada. El horario se liberó.</p>}
      {estado === 'no-cancelada' && <p role="alert">Esta cita ya no se puede cancelar.</p>}
      {settings ? <section className="studio-card admin-section">
        <h2>Horarios y pausas</h2>
        <BarberAgendaForm slug={barber.slug} operation={accion} pauseId={pausa} />
      </section> : <section className="agenda-appointments" aria-label={history ? 'Historial' : 'Próximas citas'}>
        {appointments.length === 0 && <div className="studio-card agenda-empty">
          <CalendarDays aria-hidden="true" /><p>{history ? 'Aún no hay citas en el historial.' : 'Aún no tienes citas próximas.'}</p>
        </div>}
        {appointments.map(item => <article className="studio-card agenda-appointment" key={item.id}>
          <div className="agenda-time">
            <Clock3 size={17} aria-hidden="true" />
            <strong>{item.start.slice(11, 16)}</strong><span>hasta {item.end.slice(11, 16)}</span>
          </div>
          <div className="agenda-info">
            <p className="agenda-date">{appointmentDate.format(new Date(item.start.slice(0, 10) + 'T12:00:00Z'))}</p>
            <h2>{item.service ?? 'Cita'}</h2>
            {item.customer && <p>{item.customer}</p>}
            {item.modality && <p>{item.modality}</p>}
            <p className="agenda-recorded">{item.created ? 'Agendada el ' + recordedDate.format(new Date(item.created)) : 'Fecha de registro no disponible'}</p>
            {item.cancelled && <p className="agenda-recorded">Cancelada el {recordedDate.format(new Date(item.cancelled))}</p>}
          </div>
          {!history && (cancelar === item.id ? <StudioDialog title="Cancelar cita" closeHref="/agenda">
            <p>¿Cancelar esta cita y liberar su horario?</p>
            <form action={cancelAppointment}>
              <input type="hidden" name="id" value={item.id} />
              <button type="submit" className="studio-button outline-button">Confirmar cancelación</button>
            </form>
            <Link href="/agenda">Conservar cita</Link>
          </StudioDialog> : <Link className="studio-button outline-button" href={'/agenda?cancelar=' + encodeURIComponent(item.id)}>Cancelar cita</Link>)}
        </article>)}
      </section>}
    </> : <p>El administrador debe vincular tu cuenta a una ficha de barbero.</p>}
  </main>;
}
