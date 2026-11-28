'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, House, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { diagnosisNotice, modalities, services } from '@/data/studio';
import { saveAppointmentReminder } from './AppointmentReminder';
import { boliviaDate, priceLabel, whatsappUrl } from '@/lib/studio';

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
  const formRef = useRef<HTMLFormElement>(null);
  const pendingRequest = useRef(false);
  const [reserving, setReserving] = useState(false);
  const [reservationError, setReservationError] = useState('');
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const [review, setReview] = useState<{ message: string; requestId: string; selection: typeof selection; reminder: Pick<Booking, 'service' | 'date' | 'time'> }>();
  const preview = review && review.selection === selection ? review.message : '';
  const reviewUrl = preview ? whatsappUrl(preview) : undefined;
  const { register, control, setValue, setError, handleSubmit, formState: { errors } } = useForm<Booking>({
    resolver: zodResolver(schema), defaultValues,
  });
  const selected = useWatch({ control, name: 'service' });
  const modality = useWatch({ control, name: 'modality' });
  useEffect(() => {
    if (!selection) return;
    setValue('service', selection.slug, { shouldValidate: true });
    setValue('variant', '');
  }, [selection, setValue]);
  const service = services.find(({ slug }) => slug === selected);

  function submit(data: Booking) {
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
    setReservationError('');
    setReview({ message, requestId: crypto.randomUUID(), selection, reminder: { service: data.service, date: data.date, time: data.time } });
  }

  useEffect(() => {
    if (preview) reviewHeading.current?.focus();
  }, [preview]);

  async function reserveAndOpenWhatsApp() {
    if (!review || !reviewUrl || pendingRequest.current) return;
    pendingRequest.current = true;
    setReserving(true);
    setReservationError('');
    const popup = window.open('about:blank', '_blank');
    if (popup) popup.opener = null;

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: review.reminder.date, time: review.reminder.time, requestId: review.requestId }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setReservationError(result?.message || 'No pudimos comprobar la hora. Intenta de nuevo.');
        if (response.status === 409 || response.status === 400) {
          setReview(undefined);
          setError('time', { type: 'server', message: result?.message || 'Elige otra hora.' }, { shouldFocus: true });
        }
        popup?.close();
        return;
      }
      saveAppointmentReminder(review.reminder);
      if (popup && !popup.closed) popup.location.replace(reviewUrl);
      else window.location.assign(reviewUrl);
    } catch {
      popup?.close();
      setReservationError('No pudimos comprobar la hora. Intenta de nuevo.');
    } finally {
      pendingRequest.current = false;
      setReserving(false);
    }
  }

  const field = (name: keyof Booking) => errors[name] && <p id={`${name}-error`} className="field-error">{errors[name]?.message}</p>;
  const a11y = (name: keyof Booking) => ({ 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-error` : undefined });
  return (
    <form ref={formRef} className="booking-form studio-card" onSubmit={handleSubmit(submit)} onChange={() => { setReview(undefined); setReservationError(''); }} noValidate>
      <div className="field-grid">
        <label>Nombre completo<input autoComplete="name" {...register('name')} {...a11y('name')} />{field('name')}</label>
        <label>Servicio<select {...register('service', { onChange: () => setValue('variant', '') })} {...a11y('service')}>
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
      <div className="field-grid">
        <label>Fecha preferida<input type="date" min={boliviaDate()} {...register('date')} {...a11y('date')} />{field('date')}</label>
        <label>Hora preferida<input type="time" {...register('time')} {...a11y('time')} />{field('time')}</label>
        {modality === 'Domicilio' && <>
          <label><span id="booking-address-label">Dirección</span><input aria-labelledby="booking-address-label" autoComplete="street-address" {...register('address')} {...a11y('address')} />{field('address')}</label>
          <label>Referencias<input {...register('references')} /></label>
        </>}
      </div>
      {modality === 'Domicilio' && <p>Traslado por confirmar.</p>}
      <label>¿Qué te gustaría que mejoremos? (opcional)<textarea placeholder={service?.diagnosis ? 'Por ejemplo, quiero un color más uniforme o rizos más definidos' : 'Por ejemplo, quiero un corte más fácil de peinar'} rows={3} {...register('notes')} /></label>
      <p>El estudio confirma el horario y el precio por WhatsApp.</p>
      <div><button className="studio-button primary-button" type="submit" disabled={reserving}>Revisar mi solicitud</button></div>
      {reservationError && !errors.time && <p className="field-error" role="alert">{reservationError}</p>}
      {preview && <div className="booking-review" aria-labelledby="booking-review-title">
        <h3 id="booking-review-title" tabIndex={-1} ref={reviewHeading}>Revisa tu solicitud</h3>
        <p>{reviewUrl ? 'Revisa los datos y envía el mensaje por WhatsApp.' : 'WhatsApp pendiente de configuración.'}</p>
        <pre className="message-preview">{preview}</pre>
        <div className="studio-actions">
          {reviewUrl && <button className="studio-button primary-button" type="button" disabled={reserving} onClick={reserveAndOpenWhatsApp}>{reserving ? 'Comprobando hora…' : 'Abrir WhatsApp'}</button>}
          <button className="studio-button" type="button" disabled={reserving} onClick={() => { setReview(undefined); formRef.current?.querySelector('input')?.focus(); }}>Editar solicitud</button>
        </div>
      </div>}
    </form>
  );
}
