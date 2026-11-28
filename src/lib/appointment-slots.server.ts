import { mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import postgres from 'postgres';

type Slot = { date: string; time: string; requestId: string };
const schema = `
  CREATE TABLE IF NOT EXISTS studio_appointment_slots (
    appointment_date TEXT NOT NULL,
    appointment_time TEXT NOT NULL,
    request_id TEXT NOT NULL,
    PRIMARY KEY (appointment_date, appointment_time)
  )
`;
const reserve = `
  INSERT INTO studio_appointment_slots (appointment_date, appointment_time, request_id)
  VALUES
`;
const conflict = `
  ON CONFLICT (appointment_date, appointment_time) DO UPDATE
  SET request_id = excluded.request_id
  WHERE studio_appointment_slots.request_id = excluded.request_id
  RETURNING request_id
`;

let local: DatabaseSync | undefined;
const remote = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 2 }) : undefined;
let ready: Promise<unknown> | undefined;

export async function reserveAppointmentSlot({ date, time, requestId }: Slot) {
  if (remote) {
    ready ??= remote.begin(async (transaction) => {
      await transaction`SELECT pg_advisory_xact_lock(1832752041)`;
      await transaction.unsafe(schema);
    }).catch((error: unknown) => {
      ready = undefined;
      throw error;
    });
    await ready;
    const rows = await remote.unsafe(reserve + '($1, $2, $3)' + conflict, [date, time, requestId]);
    return rows.length === 1;
  }

  if (process.env.VERCEL) throw new Error('Configure DATABASE_URL on Vercel.');

  if (!local) {
    const path = join(process.cwd(), '.studio-data', basename(process.env.BOOKING_DATABASE_FILE || 'appointments.sqlite'));
    mkdirSync(dirname(path), { recursive: true });
    const database = new DatabaseSync(path);
    database.exec('PRAGMA busy_timeout = 5000');
    database.exec(schema);
    local = database;
  }
  return Boolean(local.prepare(reserve + '(?, ?, ?)' + conflict).get(date, time, requestId));
}
