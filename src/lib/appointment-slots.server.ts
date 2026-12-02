import { mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import postgres from 'postgres';
import { bookingClosingTime, bookingOpeningTime, bookingPreparationStart, fitsBookingHours, legacyDurationMinutes, preparationMinutes, shiftBookingTime } from './booking-time';

type Slot = { date: string; time: string; requestId: string; durationMinutes: number };
const schema = `
  CREATE TABLE IF NOT EXISTS studio_appointment_slots (
    appointment_date TEXT NOT NULL,
    appointment_time TEXT NOT NULL,
    request_id TEXT NOT NULL,
    PRIMARY KEY (appointment_date, appointment_time)
  )
`;
const intervalSchema = `
  CREATE TABLE IF NOT EXISTS studio_appointment_intervals (
    request_id TEXT PRIMARY KEY NOT NULL,
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL
  )
`;

// A legacy row contains only the appointment start, so use the longest
// service duration when deciding whether it intersects a new interval.
const legacyClock = "(appointment_date || 'T' || appointment_time)";
const scheduleLock = 1832752041;
let local: DatabaseSync | undefined;
const remote = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 2 }) : undefined;
let ready: Promise<unknown> | undefined;

function prepareRemote(connection: NonNullable<typeof remote>) {
  ready ??= connection.begin(async (transaction) => {
    await transaction`SELECT pg_advisory_xact_lock(${scheduleLock})`;
    await transaction.unsafe(schema);
    await transaction.unsafe(intervalSchema);
  }).catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

function getLocalDatabase() {
  if (process.env.VERCEL) throw new Error('Configure DATABASE_URL on Vercel.');

  if (!local) {
    const path = join(process.cwd(), '.studio-data', basename(process.env.BOOKING_DATABASE_FILE || 'appointments.sqlite'));
    mkdirSync(dirname(path), { recursive: true });
    const database = new DatabaseSync(path);
    database.exec('PRAGMA busy_timeout = 5000');
    database.exec(schema);
    database.exec(intervalSchema);
    local = database;
  }

  return local;
}

export async function reserveAppointmentSlot({ date, time, requestId, durationMinutes }: Slot) {
  const start = bookingPreparationStart(date, time);
  const end = shiftBookingTime(date, time, durationMinutes);
  const legacyLowerBound = shiftBookingTime(start.slice(0, 10), start.slice(11), -legacyDurationMinutes);
  const legacyUpperBound = shiftBookingTime(date, time, durationMinutes + preparationMinutes);

  if (remote) {
    await prepareRemote(remote);

    return remote.begin(async (transaction) => {
      await transaction`SELECT pg_advisory_xact_lock(${scheduleLock})`;
      const [existing] = await transaction`
        SELECT starts_at, ends_at FROM studio_appointment_intervals WHERE request_id = ${requestId}
      `;
      if (existing) return existing.ends_at === end && (existing.starts_at === start || existing.starts_at === shiftBookingTime(date, time, -preparationMinutes));

      const overlaps = await transaction`
        SELECT 1 FROM studio_appointment_intervals
        WHERE starts_at < ${end} AND ends_at > ${start} LIMIT 1
      `;
      if (overlaps.length) return false;

      const legacyOverlaps = await transaction.unsafe(
        'SELECT 1 FROM studio_appointment_slots WHERE ' + legacyClock + ' > $1 AND ' + legacyClock + ' < $2 LIMIT 1',
        [legacyLowerBound, legacyUpperBound],
      );
      if (legacyOverlaps.length) return false;

      await transaction`
        INSERT INTO studio_appointment_intervals (request_id, starts_at, ends_at)
        VALUES (${requestId}, ${start}, ${end})
      `;
      return true;
    });
  }

  const database = getLocalDatabase();
  database.exec('BEGIN IMMEDIATE');
  try {
    const existing = database.prepare(
      'SELECT starts_at, ends_at FROM studio_appointment_intervals WHERE request_id = ?',
    ).get(requestId);
    if (existing) return existing.ends_at === end && (existing.starts_at === start || existing.starts_at === shiftBookingTime(date, time, -preparationMinutes));

    const overlaps = database.prepare(
      'SELECT 1 FROM studio_appointment_intervals WHERE starts_at < ? AND ends_at > ? LIMIT 1',
    ).get(end, start);
    if (overlaps) return false;

    const legacyOverlaps = database.prepare(
      'SELECT 1 FROM studio_appointment_slots WHERE ' + legacyClock + ' > ? AND ' + legacyClock + ' < ? LIMIT 1',
    ).get(legacyLowerBound, legacyUpperBound);
    if (legacyOverlaps) return false;

    database.prepare(
      'INSERT INTO studio_appointment_intervals (request_id, starts_at, ends_at) VALUES (?, ?, ?)',
    ).run(requestId, start, end);
    database.exec('COMMIT');
    return true;
  } finally {
    if (database.isTransaction) database.exec('ROLLBACK');
  }
}

type Interval = { starts_at: string; ends_at: string };
type LegacyClock = { appointment_date: string; appointment_time: string };

export async function listAvailableTimes(date: string, duration: number, now: string) {
  const from = shiftBookingTime(date, '00:00', -preparationMinutes);
  const until = shiftBookingTime(date, '00:00', 24 * 60 + duration);
  const legacyFrom = shiftBookingTime(date, '00:00', -preparationMinutes - legacyDurationMinutes);
  const legacyUntil = shiftBookingTime(date, '00:00', 24 * 60 + duration + preparationMinutes);
  let intervals: Interval[];
  let legacy: LegacyClock[];

  if (remote) {
    await prepareRemote(remote);
    intervals = await remote<Interval[]>`
      SELECT starts_at, ends_at FROM studio_appointment_intervals
      WHERE starts_at < ${until} AND ends_at > ${from}
    `;
    legacy = await remote.unsafe<LegacyClock[]>(
      'SELECT appointment_date, appointment_time FROM studio_appointment_slots WHERE ' + legacyClock + ' > $1 AND ' + legacyClock + ' < $2',
      [legacyFrom, legacyUntil],
    );
  } else {
    const database = getLocalDatabase();
    intervals = database.prepare(
      'SELECT starts_at, ends_at FROM studio_appointment_intervals WHERE starts_at < ? AND ends_at > ?',
    ).all(until, from) as Interval[];
    legacy = database.prepare(
      'SELECT appointment_date, appointment_time FROM studio_appointment_slots WHERE ' + legacyClock + ' > ? AND ' + legacyClock + ' < ?',
    ).all(legacyFrom, legacyUntil) as LegacyClock[];
  }
  for (const { appointment_date, appointment_time } of legacy) {
    intervals.push({
      starts_at: shiftBookingTime(appointment_date, appointment_time, -preparationMinutes),
      ends_at: shiftBookingTime(appointment_date, appointment_time, legacyDurationMinutes),
    });
  }

  intervals.sort((first, second) => first.starts_at.localeCompare(second.starts_at));
  const available: string[] = [];
  let candidate = date + 'T' + bookingOpeningTime;
  while (candidate.startsWith(date + 'T') && fitsBookingHours(candidate.slice(11))) {
    const time = candidate.slice(11);
    const start = bookingPreparationStart(date, time);
    const end = shiftBookingTime(date, time, duration);
    const conflict = intervals.find((interval) => interval.starts_at < end && interval.ends_at > start);
    if (conflict) {
      candidate = shiftBookingTime(conflict.ends_at.slice(0, 10), conflict.ends_at.slice(11), preparationMinutes);
      continue;
    }
    if (start >= now) available.push(time);
    if (time === bookingClosingTime) break;
    const nextHour = shiftBookingTime(date, time, 60);
    const closing = date + 'T' + bookingClosingTime;
    candidate = nextHour < closing ? nextHour : closing;
  }
  return available;
}
