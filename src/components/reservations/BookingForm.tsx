'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, House, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { diagnosisNotice, modalities, services } from '@/data/studio';
import { saveAppointmentReminder } from './AppointmentReminder';
import { boliviaDate, durationLabel, priceLabel, whatsappUrl } from '@/lib/studio';

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre completo.'),
  service: z.string().min(1, 'Selecciona un servicio.'),
  variant: z.string(),
  modality: z.string().refine((value) => modalities.some((item) => item === value), 'Selecciona una modalidad.'),
  date: z.iso.date({ error: 'Selecciona una fecha válida.' }).refine((date) => date >= boliviaDate(), 'Selecciona hoy o una fecha futura.'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Selecciona una hora válida.'),
  address: z.string().trim(),
  references: z.string().trim(),
  notes: z.string().trim(),
}).superRefine((data, context) => {
  const service = services.find(({ slug }) => slug === data.service);
  if (service?.variants && !service.variants.includes(data.variant)) {
    context.addIssue({ code: 'custom', path: ['variant'], message: 'Selecciona un tipo de ondulación.' });
  }
  if (data.modality === 'Domicilio' && !data.address) {
    context.addIssue({ code: 'custom', path: ['address'], message: 'Escribe la dirección para la atención a domicilio.' });
  }
});

type Booking = z.infer<typeof schema>;
const modalityIcons = [House, MapPin, Building2];
const defaultValues: Booking = { name: '', service: '', variant: '', modality: '', date: '', time: '', address: '', references: '', notes: '' };

export function BookingForm({ selection }: { selection?: { slug: string } }) {
  const pendingRequest = useRef(false);
  const [reserving, setReserving] = useState(false);
  const [reservationError, setReservationError] = useState('');
  const attempt = useRef<{ key: string; requestId: string } | undefined>(undefined);
  const { register, control, setValue, setError, handleSubmit, formState: { errors } } = useForm<Booking>({
    resolver: zodResolver(schema), defaultValues,
  });
  const selected = useWatch({ control, name: 'service' });
  const modality = useWatch({ control, name: 'modality' });
  const date = useWatch({ control, name: 'date' });
  const [availability, setAvailability] = useState<{ key: string; times?: string[] }>();
  const [revision, setRevision] = useState(0);
  const query = selected && date ? new URLSearchParams({ date, service: selected }).toString() : '';
  const availabilityKey = query + ':' + revision;
  const result = query && availability?.key === availabilityKey ? availability : undefined;

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    async function loadTimes() {
      try {
        const response = await fetch('/api/appointments?' + query, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Availability request failed');
        const { times } = await response.json() as { times: string[] };
        if (!controller.signal.aborted) setAvailability({ key: availabilityKey, times });
      } catch {
        if (!controller.signal.aborted) setAvailability({ key: availabilityKey });
      }
    }
    void loadTimes();
    return () => controller.abort();
  }, [availabilityKey, query]);

  useEffect(() => {
    if (!selection) return;
    setValue('service', selection.slug, { shouldValidate: true });
    setValue('variant', '');
    setValue('time', '');
  }, [selection, setValue]);
  const service = services.find(({ slug }) => slug === selected);

  async function submit(data: Booking) {
    if (pendingRequest.current) return;
    const booked = services.find(({ slug }) => slug === data.service);
    if (!booked) return;
    const message = [
      'Hola, Really Style Studio. Quisiera solicitar una cita.',
      `Nombre: ${data.name}`, `Servicio: ${booked.name}`,
      booked.variants && `Variante: ${data.variant}`, `Modalidad: ${data.modality}`,
      `Fecha: ${data.date}`, `Hora: ${data.time}`,
      data.modality === 'Domicilio' && `Dirección: ${data.address}`,
      data.modality === 'Domicilio' && data.references && `Referencias: ${data.references}`,
      data.notes && `Observaciones: ${data.notes}`,
      booked.diagnosis && `Diagnóstico previo: solicito una evaluación. ${priceLabel(booked)}; cotización final pendiente.`,
      'Quedo pendiente de la confirmación de mi cita.',
    ].filter(Boolean).join('\n');
    const url = whatsappUrl(message);
    if (!url) {
      setReservationError('WhatsApp pendiente de configuración.');
      return;
    }

    const reminder = { service: data.service, date: data.date, time: data.time };
    const slot = { ...reminder, modality: data.modality };
    const key = JSON.stringify(slot);
    if (attempt.current?.key !== key) {
      attempt.current = { key, requestId: crypto.randomUUID() };
    }
    const { requestId } = attempt.current;
    pendingRequest.current = true;
    setReserving(true);
    setReservationError('');

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...slot, requestId }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        const error = result?.message || 'No pudimos comprobar la hora. Intenta de nuevo.';
        if (response.status === 409 || response.status === 400) {
          setValue('time', '');
          setRevision((value) => value + 1);
          setError('time', { type: 'server', message: error }, { shouldFocus: true });
        } else {
          setReservationError(error);
        }
        return;
      }
      saveAppointmentReminder({ ...reminder, modality: modalities.find((item) => item === data.modality) });
      window.location.assign(url);
    } catch {
      setReservationError('No pudimos completar la solicitud. Intenta de nuevo.');
    } finally {
      pendingRequest.current = false;
      setReserving(false);
    }
  }

  const field = (name: keyof Booking) => errors[name] && <p id={`${name}-error`} className="field-error">{errors[name]?.message}</p>;
  const a11y = (name: keyof Booking) => ({ 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-error` : undefined });
  return (
    <form className="booking-form studio-card" onSubmit={(event) => void handleSubmit(submit)(event)} onChange={() => setReservationError('')} noValidate>
      <div className="field-grid">
        <label>Nombre completo<input autoComplete="name" {...register('name')} {...a11y('name')} />{field('name')}</label>
        <label>Servicio<select {...register('service', { onChange: () => { setValue('variant', ''); setValue('time', ''); } })} {...a11y('service')}>
          <option value="">Selecciona un servicio</option>
          {services.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select>{field('service')}</label>
        {service?.variants && <label>Variante<select {...register('variant')} {...a11y('variant')}>
          <option value="">Selecciona la variante</option>
          {service.variants.map((value) => <option key={value}>{value}</option>)}
        </select>{field('variant')}</label>}
      </div>
      {service && <div className="booking-notice">
        <strong>{service.name}{service.price !== undefined && <> · {priceLabel(service)}</>}</strong>
        {service.durationMinutes && <p>Duración estimada: {durationLabel(service)}.</p>}
        {service.priceNote && <p>{service.priceNote}</p>}
        {service.diagnosis && <p>{diagnosisNotice}</p>}
      </div>}
      <fieldset>
        <legend>Modalidad de atención</legend>
        <div className="modality-options">
          {modalities.map((item, index) => {
            const Icon = modalityIcons[index];
            return <label key={item} className="modality"><input type="radio" value={item} {...register('modality')} {...a11y('modality')} /><Icon size={20} aria-hidden="true" />{item}</label>;
          })}
        </div>
        {field('modality')}
      </fieldset>
      <div className="field-grid booking-time-fields">
        <label>Fecha preferida<input type="date" min={boliviaDate()} {...register('date', { onChange: () => setValue('time', '') })} {...a11y('date')} />{field('date')}</label>
        <div>
          <label>Hora preferida
            <select {...register('time')} {...a11y('time')} disabled={!result?.times?.length}>
              <option value="">{!query ? 'Elige servicio y fecha' : !result ? 'Consultando horarios…' : !result.times ? 'Horarios no disponibles' : !result.times.length ? 'Sin horarios libres' : 'Selecciona una hora'}</option>
              {result?.times?.map((time) => <option key={time} value={time}>{time}</option>)}
            </select>
          </label>
          {field('time')}
          {result && !result.times && <button className="text-link" type="button" onClick={() => setRevision((value) => value + 1)}>Volver a consultar</button>}
        </div>
      </div>
      {modality === 'Domicilio' && (
        <div className="field-grid">
          <label><span id="booking-address-label">Dirección</span><input aria-labelledby="booking-address-label" autoComplete="street-address" {...register('address')} {...a11y('address')} />{field('address')}</label>
          <label>Referencias<input {...register('references')} /></label>
        </div>
      )}
      {modality === 'Domicilio' && <p>Traslado por confirmar.</p>}
      <label>¿Qué te gustaría que mejoremos? (opcional)<textarea placeholder={service?.diagnosis ? 'Por ejemplo, quiero un color más uniforme o rizos más definidos' : 'Por ejemplo, quiero un corte más fácil de peinar'} rows={3} {...register('notes')} /></label>
      <div><button className="studio-button primary-button" type="submit" disabled={reserving}>{reserving ? 'Comprobando hora…' : 'Solicitar cita'}</button></div>
      {reservationError && !errors.time && <p className="field-error" role="alert">{reservationError}</p>}
    </form>
  );
}
