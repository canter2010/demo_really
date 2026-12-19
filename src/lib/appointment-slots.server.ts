import { mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import postgres from 'postgres';
import { bookingClosingTime, bookingOpeningTime, bookingNoticeCutoff, legacyDurationMinutes, preparationMinutes, shiftBookingTime } from './booking-time';

type Slot = { date: string; time: string; requestId: string; durationMinutes: number; barber?: string; customerName?: string; serviceName?: string; modality?: string };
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
    await transaction`ALTER TABLE studio_appointment_intervals ADD COLUMN IF NOT EXISTS barber_id TEXT`;
  }).catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

function getLocalDatabase() {
  if (process.env.VERCEL) throw new Error('Configure DATABASE_URL on Vercel.');

  if (!local) {
    const path = join(process.env.STUDIO_LOCAL_DATA_DIR ?? join(process.cwd(), '.studio-data'), basename(process.env.BOOKING_DATABASE_FILE || 'appointments.sqlite'));
    mkdirSync(dirname(path), { recursive: true });
    const database = new DatabaseSync(path);
    database.exec('PRAGMA busy_timeout = 5000');
    database.exec(schema);
    database.exec(intervalSchema);
    const columns = database.prepare('PRAGMA table_info(studio_appointment_intervals)').all();
    for (const name of ['barber_id', 'customer_name', 'service_name', 'modality', 'created_at', 'cancelled_at']) {
      if (!columns.some(column => column.name === name)) database.exec('ALTER TABLE studio_appointment_intervals ADD COLUMN ' + name + ' TEXT');
    }
    local = database;
  }

  return local;
}

export async function reserveAppointmentSlot({ date, time, requestId, durationMinutes, barber, customerName, serviceName, modality }: Slot) {
  const barberId = barber ?? null;
  const start = date + 'T' + time;
  const end = shiftBookingTime(date, time, durationMinutes);
  const legacyLowerBound = shiftBookingTime(start.slice(0, 10), start.slice(11), -legacyDurationMinutes);
  const legacyUpperBound = shiftBookingTime(date, time, durationMinutes + preparationMinutes);

  if (remote) {
    await prepareRemote(remote);

    return remote.begin(async (transaction) => {
      await transaction`SELECT pg_advisory_xact_lock(${scheduleLock})`;
      const [existing] = await transaction`
        SELECT starts_at, ends_at, barber_id FROM studio_appointment_intervals WHERE request_id = ${requestId}
      `;
      if (existing) return existing.barber_id === barberId && existing.ends_at === end && (existing.starts_at === start || existing.starts_at === shiftBookingTime(date, time, -preparationMinutes));

      const overlaps = await transaction`
        SELECT 1 FROM studio_appointment_intervals
        WHERE starts_at < ${end} AND ends_at > ${start}
          AND (${barberId}::text IS NULL OR barber_id IS NULL OR barber_id = ${barberId}) LIMIT 1
      `;
      if (overlaps.length) return false;

      const legacyOverlaps = await transaction.unsafe(
        'SELECT 1 FROM studio_appointment_slots WHERE ' + legacyClock + ' > $1 AND ' + legacyClock + ' < $2 LIMIT 1',
        [legacyLowerBound, legacyUpperBound],
      );
      if (legacyOverlaps.length) return false;

      await transaction`
        INSERT INTO studio_appointment_intervals (request_id, starts_at, ends_at, barber_id)
        VALUES (${requestId}, ${start}, ${end}, ${barberId})
      `;
      return true;
    });
  }

  const database = getLocalDatabase();
  database.exec('BEGIN IMMEDIATE');
  try {
    const existing = database.prepare(
      'SELECT starts_at, ends_at, barber_id, cancelled_at FROM studio_appointment_intervals WHERE request_id = ?',
    ).get(requestId);
    if (existing) return existing.cancelled_at == null && existing.barber_id === barberId && existing.ends_at === end && (existing.starts_at === start || existing.starts_at === shiftBookingTime(date, time, -preparationMinutes));

    const overlaps = database.prepare(
      'SELECT 1 FROM studio_appointment_intervals WHERE starts_at < ? AND ends_at > ? AND cancelled_at IS NULL AND (? IS NULL OR barber_id IS NULL OR barber_id = ?) LIMIT 1',
    ).get(end, start, barberId, barberId);
    if (overlaps) return false;

    const legacyOverlaps = database.prepare(
      'SELECT 1 FROM studio_appointment_slots WHERE ' + legacyClock + ' > ? AND ' + legacyClock + ' < ? LIMIT 1',
    ).get(legacyLowerBound, legacyUpperBound);
    if (legacyOverlaps) return false;

    database.prepare(
      'INSERT INTO studio_appointment_intervals (request_id, starts_at, ends_at, barber_id, customer_name, service_name, modality, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(requestId, start, end, barberId, customerName ?? null, serviceName ?? null, modality ?? null, new Date().toISOString());
    database.exec('COMMIT');
    return true;
  } finally {
    if (database.isTransaction) database.exec('ROLLBACK');
  }
}

type Interval = { starts_at: string; ends_at: string };
type LegacyClock = { appointment_date: string; appointment_time: string };

export async function listAvailableTimes(date: string, duration: number, now: string, opening = bookingOpeningTime, closingTime = bookingClosingTime, barber?: string, pauses: Interval[] = []) {
  const barberId = barber ?? null;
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
        AND (${barberId}::text IS NULL OR barber_id IS NULL OR barber_id = ${barberId})
    `;
    legacy = await remote.unsafe<LegacyClock[]>(
      'SELECT appointment_date, appointment_time FROM studio_appointment_slots WHERE ' + legacyClock + ' > $1 AND ' + legacyClock + ' < $2',
      [legacyFrom, legacyUntil],
    );
  } else {
    const database = getLocalDatabase();
    intervals = database.prepare(
      'SELECT starts_at, ends_at FROM studio_appointment_intervals WHERE starts_at < ? AND ends_at > ? AND cancelled_at IS NULL AND (? IS NULL OR barber_id IS NULL OR barber_id = ?)',
    ).all(until, from, barberId, barberId) as Interval[];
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

  intervals.push(...pauses);
  const candidates = new Set<string>();
  const closing = date + 'T' + closingTime;
  for (let candidate = date + 'T' + opening; candidate <= closing;) {
    candidates.add(candidate.slice(11));
    candidate = shiftBookingTime(date, candidate.slice(11), 60);
  }

  for (const interval of intervals) {
    const endMinute = Number(interval.ends_at.slice(14));
    const next = shiftBookingTime(interval.ends_at.slice(0, 10), interval.ends_at.slice(11), (30 - endMinute % 30) % 30);
    if (next.startsWith(date + 'T') && next >= date + 'T' + opening && next <= closing) {
      candidates.add(next.slice(11));
    }
  }

  return [...candidates].sort().filter((time) => {
    const start = date + 'T' + time;
    const end = shiftBookingTime(date, time, duration);
    return bookingNoticeCutoff(date, time, opening) >= now
      && !intervals.some((interval) => interval.starts_at < end && interval.ends_at > start);
  });
}

export type BarberAppointment = {
  id: string; start: string; end: string; customer: string | null;
  service: string | null; modality: string | null; created: string | null; cancelled: string | null;
};

export function listBarberAppointments(barber: string, since: string) {
  return getLocalDatabase().prepare(`
    SELECT request_id AS id, starts_at AS start, ends_at AS end, customer_name AS customer,
      service_name AS service, modality, created_at AS created, cancelled_at AS cancelled
    FROM studio_appointment_intervals WHERE barber_id = ? AND starts_at >= ?
    ORDER BY starts_at ASC
  `).all(barber, since) as BarberAppointment[];
}

export function cancelBarberAppointment(barber: string, id: string, now: string) {
  return Boolean(getLocalDatabase().prepare(`
    UPDATE studio_appointment_intervals SET cancelled_at = ?
    WHERE request_id = ? AND barber_id = ? AND cancelled_at IS NULL AND starts_at >= ?
  `).run(new Date().toISOString(), id, barber, now).changes);
}
