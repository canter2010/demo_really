export const bookingOpeningTime = '08:00';
export const bookingClosingTime = '19:00';
export const preparationMinutes = 60;
export const legacyDurationMinutes = 300;

// Interpret date and time as wall-clock values in the same time zone.
export function shiftBookingTime(date: string, time: string, minutes: number) {
  const clock = new Date(date + 'T' + time + ':00Z');
  return new Date(clock.getTime() + minutes * 60_000).toISOString().slice(0, 16);
}

export function bookingNoticeCutoff(date: string, time: string, opening = bookingOpeningTime) {
  return shiftBookingTime(date, time, time === opening ? 0 : -preparationMinutes);
}

export function fitsBookingHours(time: string, opening = bookingOpeningTime, closing = bookingClosingTime) {
  return time >= opening && time <= closing && (time.endsWith(':00') || time.endsWith(':30'));
}