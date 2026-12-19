import Link from 'next/link';
import { StudioDialog } from '@/components/ui/StudioDialog';
import { barberSchedule } from '@/lib/studio-admin.server';
import { saveBarberAgenda } from './actions';

const weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const settings = '/agenda?vista=horarios';

export function BarberAgendaForm({ slug, operation, pauseId }: { slug: string; operation?: string; pauseId?: string }) {
  const schedule = barberSchedule(slug);
  const selectedPause = schedule.pauses.find(pause => pause.id === pauseId);
  const weekly = operation === 'weekly';

  return (
    <>
      <p>Primera cita {schedule.opening} · Última cita {schedule.closing}</p>
      <div className="admin-nav">
        <Link href={settings + '&accion=hours'}>Editar horario</Link>
        <Link href={settings + '&accion=pause'}>Agregar pausa</Link>
        <Link href={settings + '&accion=weekly'}>Bloquear cada semana</Link>
      </div>
      {operation === 'hours' && <StudioDialog title="Editar mi horario" closeHref={settings}>
        <form action={saveBarberAgenda} className="access-form admin-editor">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="operation" value="hours" />
          <div className="admin-fields">
            <label>Primera cita<input name="opening" type="time" step={1800} defaultValue={schedule.opening} required /></label>
            <label>Última cita<input name="closing" type="time" step={1800} defaultValue={schedule.closing} required /></label>
          </div>
          <button className="studio-button primary-button" type="submit">Guardar mi horario</button>
        </form>
      </StudioDialog>}
      {(operation === 'pause' || weekly) && <StudioDialog title={weekly ? 'Bloqueo semanal' : 'Agregar pausa'} closeHref={settings}>
        <form action={saveBarberAgenda} className="access-form admin-editor">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="operation" value={operation} />
          <div className="admin-fields">
            {weekly ? <label>Día de la semana<select name="weekday" required defaultValue="">
              <option value="" disabled>Selecciona un día</option>
              {weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}
            </select></label> : <label>Fecha de pausa<input name="date" type="date" required /></label>}
            <label>Desde<input name="from" type="time" required /></label>
            <label>Reanudar a las<input name="until" type="time" required /></label>
          </div>
          <button className="studio-button primary-button" type="submit">Guardar bloqueo</button>
        </form>
      </StudioDialog>}
      {schedule.pauses.length ? <h3>Bloqueos guardados</h3> : <p>No tienes bloqueos guardados.</p>}
      {schedule.pauses.map(pause => <div key={pause.id} className="admin-nav">
        <span>{'date' in pause ? pause.date : 'Cada ' + weekdays[pause.weekday].toLowerCase()} · {pause.from} a {pause.until}</span>
        <Link href={settings + '&accion=resume&pausa=' + encodeURIComponent(pause.id)}>Quitar pausa</Link>
      </div>)}
      {operation === 'resume' && selectedPause && <StudioDialog title="Quitar pausa" closeHref={settings}>
        <p>El horario volverá a estar disponible si no hay otro bloqueo o una cita.</p>
        <form action={saveBarberAgenda} className="admin-editor">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="operation" value="resume" />
          <input type="hidden" name="pauseId" value={selectedPause.id} />
          <button className="studio-button primary-button" type="submit">Confirmar</button>
        </form>
      </StudioDialog>}
    </>
  );
}
