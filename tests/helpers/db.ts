/**
 * In-memory Postgres (PGlite) with small stand-ins for the Supabase `auth`
 * and `storage` schemas, so the REAL migration (permissions + signup logic)
 * runs in the tests exactly as in production.
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const SUPABASE_STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
create function storage.filename(name text) returns text language sql immutable as
  $$ select (string_to_array(name, '/'))[array_length(string_to_array(name, '/'), 1)] $$;
`;

const GRANTS = `
grant usage on schema public, auth, storage to anon, authenticated;
grant all on all tables in schema public to authenticated;
grant all on storage.objects to authenticated;
grant execute on function auth.uid() to authenticated;
`;

export type Db = Awaited<ReturnType<typeof createDb>>;

export async function createDb() {
  const pg = await PGlite.create();
  const migration = readFileSync(path.join(__dirname, '../../supabase/migrations/0001_init.sql'), 'utf8');
  await pg.exec(SUPABASE_STUB);
  await pg.exec(migration);
  await pg.exec(GRANTS);

  let n = 0;
  /** Create an account (as the setup script would) and return its id. */
  async function user(opts: { role?: 'member' | 'founder'; status?: 'pending' | 'active' | 'disabled'; name?: string } = {}) {
    n++;
    const id = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    await asAdmin(async () => {
      await pg.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `u${n}@test.it`, { full_name: opts.name ?? `Litas ${n}` }]);
      await pg.query(`update profiles set role = $2, status = $3 where id = $1`, [id, opts.role ?? 'member', opts.status ?? 'active']);
    });
    return id;
  }

  async function asAdmin<T>(fn: () => Promise<T>) {
    await pg.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
    return fn();
  }

  /** Run queries as a logged-in user, with Row Level Security applied. */
  async function as<T>(userId: string, fn: (q: typeof pg.query) => Promise<T>) {
    await pg.exec(`reset role;`);
    await pg.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId]);
    await pg.exec(`set role authenticated;`);
    try { return await fn(pg.query.bind(pg)); } finally { await pg.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
  }

  async function event(opts: { type?: 'ride' | 'aperilitas'; status?: string; max?: number | null; startsInHours?: number; deadlineInHours?: number | null } = {}) {
    const starts = new Date(Date.now() + (opts.startsInHours ?? 72) * 3600e3).toISOString();
    const deadline = opts.deadlineInHours == null ? null : new Date(Date.now() + opts.deadlineInHours * 3600e3).toISOString();
    const r = await asAdmin(() => pg.query<{ id: string }>(
      `insert into events (type, status, title, starts_at, max_participants, signup_deadline) values ($1, $2, 'Test', $3, $4, $5) returning id`,
      [opts.type ?? 'ride', opts.status ?? 'published', starts, opts.max ?? null, deadline]));
    return r.rows[0].id;
  }

  async function signups(eventId: string) {
    const r = await asAdmin(() => pg.query<{ user_id: string; status: string; guest_name: string | null; lunch: boolean; guest_lunch: boolean }>(
      `select user_id, status, guest_name, lunch, guest_lunch from signups where event_id = $1 order by created_at`, [eventId]));
    return r.rows;
  }

  return { pg, user, as, asAdmin, event, signups };
}

/** Helper: call upsert_signup as a user. */
export function signUp(db: Db, userId: string, eventId: string, o: { guest?: string; lunch?: boolean; guestLunch?: boolean; notes?: string } = {}) {
  return db.as(userId, async q => (await q<{ upsert_signup: string }>(
    `select upsert_signup($1, $2, $3, $4, $5)`, [eventId, o.guest ?? null, o.lunch ?? false, o.guestLunch ?? false, o.notes ?? ''])).rows[0].upsert_signup);
}
export function cancel(db: Db, userId: string, eventId: string) {
  return db.as(userId, async q => (await q<{ cancel_signup: string }>(`select * from cancel_signup($1)`, [eventId])).rows.map(r => r.cancel_signup));
}
