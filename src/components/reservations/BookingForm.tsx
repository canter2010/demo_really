'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowUpRight, Building2, House, MapPin } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { site } from '@/config/site';
import { diagnosisNotice, modalities, type Service } from '@/data/studio';
import { saveAppointmentReminder } from './AppointmentReminder';
import { boliviaDate, durationLabel, priceLabel, whatsappUrl } from '@/lib/studio';

function looksLikeLink(value: string) {
  return /^[a-z][a-z\d+.-]*:\/\/|^www\./i.test(value);
}

function isGoogleMapsLink(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    if (['maps.app.goo.gl', 'maps.google.com'].includes(url.hostname)) return true;
    return ['www.google.com', 'google.com', 'goo.gl'].includes(url.hostname)
      && (url.pathname === '/maps' || url.pathname.startsWith('/maps/'));
  } catch {
    return false;
  }
}

const bookingFields = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre completo.'),
  barber: z.string(),
  service: z.string().min(1, 'Selecciona un servicio.'),
  variant: z.string(),
  modality: z.string().refine((value) => modalities.some((item) => item === value), 'Selecciona una modalidad.'),
  date: z.iso.date({ error: 'Selecciona una fecha válida.' }).refine((date) => date >= boliviaDate(), 'Selecciona hoy o una fecha futura.'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Selecciona una hora válida.'),
  address: z.string().trim(),
  references: z.string().trim(),
  notes: z.string().trim(),
});

const bookingSchema = (services: readonly Service[]) => bookingFields.superRefine((data, context) => {
  const service = services.find(({ slug }) => slug === data.service);
  if (service?.variants && !service.variants.includes(data.variant)) {
    context.addIssue({ code: 'custom', path: ['variant'], message: 'Selecciona un tipo de ondulación.' });
  }
  if (data.modality === 'Domicilio') {
    if (!data.address) {
      context.addIssue({ code: 'custom', path: ['address'], message: 'Escribe la dirección o pega el enlace de Google Maps.' });
    } else if (looksLikeLink(data.address) && !isGoogleMapsLink(data.address)) {
      context.addIssue({ code: 'custom', path: ['address'], message: 'Pega un enlace válido de Google Maps o escribe la dirección.' });
    }
  }
});

type Booking = z.infer<typeof bookingFields>;
const modalityIcons = [House, MapPin, Building2];
const defaultValues: Booking = { name: '', barber: '', service: '', variant: '', modality: '', date: '', time: '', address: '', references: '', notes: '' };

export function BookingForm({ selection, services, barbers }: { selection?: { slug: string }; services: readonly Service[]; barbers: ReadonlyArray<{ slug: string; name: string }> }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const pendingRequest = useRef(false);
  const [reserving, setReserving] = useState(false);
  const [reservationError, setReservationError] = useState('');
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<{ message: string; failed?: boolean }>();
  const attempt = useRef<{ key: string; requestId: string } | undefined>(undefined);
  const { register, control, getValues, setValue, setError, clearErrors, handleSubmit, reset, formState: { errors } } = useForm<Booking>({
    resolver: zodResolver(bookingSchema(services).refine(data => !barbers.length || barbers.some(item => item.slug === data.barber), { path: ['barber'], message: 'Selecciona un barbero.' })), defaultValues,
  });
  const selected = useWatch({ control, name: 'service' });
  const barber = useWatch({ control, name: 'barber' });
  const modality = useWatch({ control, name: 'modality' });
  const date = useWatch({ control, name: 'date' });
  const [availability, setAvailability] = useState<{ key: string; times?: string[] }>();
  const [revision, setRevision] = useState(0);
  const query = selected && date && (!barbers.length || barber) ? new URLSearchParams({ date, service: selected, barber }).toString() : '';
  const availabilityKey = query + ':' + revision;
  const result = query && availability?.key === availabilityKey ? availability : undefined;

  const syncBookingFields = useCallback(() => {
    const form = formRef.current;
    if (!form) return false;

    // Browsers can restore native controls without emitting change events.
    const fields = new FormData(form);
    const serviceValue = String(fields.get('service') ?? '');
    const dateValue = String(fields.get('date') ?? '');
    const serviceChanged = serviceValue !== getValues('service');
    const dateChanged = dateValue !== getValues('date');
    if (!serviceChanged && !dateChanged) return false;

    if (serviceChanged) {
      setValue('service', serviceValue, { shouldValidate: true });
      setValue('variant', '');
    }
    if (dateChanged) setValue('date', dateValue, { shouldValidate: true });
    setValue('time', '');
    clearErrors('time');
    return true;
  }, [clearErrors, getValues, setValue]);

  useEffect(() => {
    const frame = requestAnimationFrame(syncBookingFields);
    window.addEventListener('pageshow', syncBookingFields);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pageshow', syncBookingFields);
    };
  }, [syncBookingFields]);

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

  function fillCurrentLocation() {
    if (!window.isSecureContext || !navigator.geolocation) {
      setLocationNotice({ message: 'Este navegador no puede acceder a tu ubicación desde aquí.', failed: true });
      return;
    }

    const enteredAddress = getValues('address');
    const isStillEditingLocation = () => getValues('modality') === 'Domicilio' && getValues('address') === enteredAddress;
    setLocating(true);
    setLocationNotice(undefined);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocating(false);
      if (!isStillEditingLocation()) return;
      const query = new URLSearchParams({ api: '1', query: coords.latitude + ',' + coords.longitude });
      setValue('address', 'https://www.google.com/maps/search/?' + query.toString(), { shouldDirty: true, shouldValidate: true });
      setLocationNotice({ message: 'Ubicación agregada a la solicitud.' });
    }, (error) => {
      setLocating(false);
      if (!isStillEditingLocation()) return;
      const message = error.code === error.PERMISSION_DENIED
        ? 'Activa el permiso de ubicación para este sitio en tu navegador.'
        : error.code === error.TIMEOUT
          ? 'La búsqueda de ubicación tardó demasiado. Puedes volver a intentarlo.'
          : 'El dispositivo no pudo determinar tu posición.';
      setLocationNotice({ message, failed: true });
    }, { timeout: 20000 });
  }

  async function submit(data: Booking) {
    if (pendingRequest.current || locating) return;
    const booked = services.find(({ slug }) => slug === data.service);
    if (!booked) return;
    const message = [
      'Hola, Really Style Studio. Quisiera solicitar una cita.',
      `Nombre: ${data.name}`, `Servicio: ${booked.name}`,
      booked.variants && `Variante: ${data.variant}`, `Modalidad: ${data.modality}`,
      data.barber && `Barbero: ${barbers.find(item => item.slug === data.barber)?.name}`,
      `Fecha: ${data.date}`, `Hora: ${data.time}`,
      data.modality === 'Domicilio' && `${isGoogleMapsLink(data.address) ? 'Ubicación en Google Maps' : 'Dirección'}: ${data.address}`,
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
    const slot = { ...reminder, customerName: data.name, modality: data.modality, barber: data.barber || undefined };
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
      if (response.status === 401) {
        router.replace('/?auth=login&turno=1');
        return;
      }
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
      flushSync(() => {
        reset();
        setAvailability(undefined);
        setLocationNotice(undefined);
        setReserving(false);
        attempt.current = undefined;
      });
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
    <form
      ref={formRef}
      className="booking-form studio-card"
      onFocusCapture={syncBookingFields}
      onSubmit={(event) => {
        if (syncBookingFields()) {
          event.preventDefault();
          return;
        }
        void handleSubmit(submit)(event);
      }}
      onChange={() => setReservationError('')}
      noValidate
    >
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
            return <label key={item} className="modality"><input type="radio" value={item} {...register('modality', { onChange: (event) => { if (event.target.value !== 'Domicilio') setLocationNotice(undefined); } })} {...a11y('modality')} /><Icon size={20} aria-hidden="true" />{item}</label>;
          })}
        </div>
        {field('modality')}
      </fieldset>
      {modality === 'Barbería' && (
        <aside className="booking-location" aria-label="Ubicación de la barbería">
          <h3>{site.barbershop.name}</h3>
          <a className="studio-button booking-map-button" href={site.barbershop.mapsUrl} target="_blank" rel="noreferrer">
            Google Maps <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </aside>
      )}
      {barbers.length > 0 && <label>Barbero<select {...register('barber', { onChange: () => setValue('time', '') })} {...a11y('barber')}>
        <option value="">Selecciona un barbero</option>
        {barbers.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select>{field('barber')}</label>}
      <div className="field-grid booking-time-fields">
        <label>Fecha preferida<input type="date" min={boliviaDate()} {...register('date', { onChange: () => setValue('time', '') })} {...a11y('date')} />{field('date')}</label>
        <div>
          <label>Hora preferida
            <select {...register('time')} {...a11y('time')} disabled={!result?.times?.length}>
              <option value="">{!query ? barbers.length && !barber ? 'Elige un barbero' : 'Elige servicio y fecha' : !result ? 'Consultando horarios…' : !result.times ? 'Horarios no disponibles' : !result.times.length ? 'Sin horarios libres' : 'Selecciona una hora'}</option>
              {result?.times?.map((time) => <option key={time} value={time}>{time}</option>)}
            </select>
          </label>
          {field('time')}
          {result && !result.times && <button className="text-link" type="button" onClick={() => setRevision((value) => value + 1)}>Volver a consultar</button>}
        </div>
      </div>
      {modality === 'Domicilio' && (
        <div className="booking-domicile">
          <div className="booking-address">
            <label htmlFor="booking-address">Dirección</label>
            <div className="booking-address-control">
              <input id="booking-address" placeholder="Escribe o pega el enlace" {...register('address', { onChange: () => setLocationNotice(undefined) })} {...a11y('address')} />
              <button className="booking-address-map" type="button" disabled={locating} onClick={fillCurrentLocation}>
                <MapPin size={14} aria-hidden="true" />{locating ? 'Buscando…' : 'Usar mi ubicación actual'}
              </button>
            </div>
            {field('address')}
            {locationNotice && (
              <p role="status">
                {locationNotice.message}
                {locationNotice.failed && <> Escribe la dirección o <a className="text-link" href="https://www.google.com/maps" target="_blank" rel="noreferrer">copia un enlace de Google Maps</a>.</>}
              </p>
            )}
          </div>
          <label>Descripción de la casa (opcional)<textarea rows={2} placeholder="Ej. portón negro junto a la esquina" {...register('references')} /></label>
        </div>
      )}
      <label>¿Qué te gustaría que mejoremos? (opcional)<textarea placeholder={service?.diagnosis ? 'Por ejemplo, quiero un color más uniforme o rizos más definidos' : 'Por ejemplo, quiero un corte más fácil de peinar'} rows={3} {...register('notes')} /></label>
      <div className="booking-submit">
        <button className="studio-button primary-button" type="submit" disabled={reserving || locating}>{reserving ? 'Comprobando hora…' : 'Solicitar cita'}</button>
      </div>
      {reservationError && !errors.time && <p className="field-error" role="alert">{reservationError}</p>}
    </form>
  );
}
