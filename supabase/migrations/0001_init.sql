-- =====================================================================
-- Litas Rome: schema, permissions (Row Level Security) and signup logic.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Every rule a member could try to bypass is enforced HERE, in the
-- database, in addition to the checks in the server code.
-- =====================================================================

-- gen_random_uuid() is built into Postgres 13+

-- ---------- Types ----------
create type public.member_role   as enum ('member', 'founder');
create type public.member_status as enum ('pending', 'active', 'disabled');
create type public.event_type    as enum ('aperilitas', 'ride');
create type public.event_status  as enum ('draft', 'published', 'cancelled', 'completed');
create type public.stop_kind     as enum ('start', 'pass', 'coffee', 'photo', 'lunch', 'finish');
create type public.signup_status as enum ('confirmed', 'waitlist', 'cancelled');

-- ---------- Profiles (one per account) ----------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  full_name     text not null default '' check (char_length(full_name) <= 80),
  nickname      text not null default '' check (char_length(nickname) <= 40),
  avatar_path   text,
  bike_model    text not null default '' check (char_length(bike_model) <= 80),
  phone         text check (phone is null or phone ~ '^[+0-9 ]{6,20}$'),
  role          public.member_role   not null default 'member',
  status        public.member_status not null default 'pending',
  photo_consent boolean not null default false,
  email_notifications boolean not null default true,
  privacy_accepted_at timestamptz,
  created_at    timestamptz not null default now()
);

-- ---------- Invites ----------
create table public.invites (
  code       text primary key check (char_length(code) between 6 and 40),
  note       text not null default '',
  max_uses   int  not null default 1 check (max_uses between 1 and 200),
  uses       int  not null default 0,
  expires_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Events ----------
create table public.events (
  id               uuid primary key default gen_random_uuid(),
  type             public.event_type   not null,
  status           public.event_status not null default 'draft',
  title            text not null check (char_length(title) between 2 and 120),
  description      text not null default '' check (char_length(description) <= 4000),
  starts_at        timestamptz not null,
  -- aperilitas place, or ride meeting point: {name, address, lat, lng, placeId}
  place            jsonb,
  meeting_point    text not null default '',
  difficulty       text check (difficulty is null or difficulty in ('tranquilla', 'media', 'sportiva')),
  max_participants int check (max_participants is null or max_participants between 1 and 500),
  signup_deadline  timestamptz,
  avoid_highways   boolean not null default false,
  distance_m       int,
  duration_s       int,
  route_path       jsonb,       -- simplified [[lat,lng],...] for map thumbnails and GPX
  cover_photo_id   uuid,
  is_example       boolean not null default false,  -- seed data, removable with `npm run seed:remove`
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (signup_deadline is null or signup_deadline <= starts_at)
);
create index events_starts_at_idx on public.events (starts_at);

create table public.event_stops (
  id        uuid primary key default gen_random_uuid(),
  event_id  uuid not null references public.events (id) on delete cascade,
  position  int  not null,
  kind      public.stop_kind not null,
  name      text not null check (char_length(name) between 1 and 160),
  address   text not null default '',
  lat       double precision,
  lng       double precision,
  place_id  text,
  time      text check (time is null or time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  note      text not null default '' check (char_length(note) <= 300),
  unique (event_id, position) deferrable initially deferred
);

-- ---------- Signups ----------
create table public.signups (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  status      public.signup_status not null default 'confirmed',
  guest_name  text check (guest_name is null or char_length(guest_name) between 1 and 80),
  lunch       boolean not null default false,
  guest_lunch boolean not null default false,
  notes       text not null default '' check (char_length(notes) <= 300),
  queued_at   timestamptz,   -- position in the waiting list
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (event_id, user_id)
);
create index signups_event_idx on public.signups (event_id, status);

-- ---------- Photos ----------
create table public.photos (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  path       text not null,
  thumb_path text not null,
  width      int not null,
  height     int not null,
  bytes      int not null,
  created_at timestamptz not null default now()
);
create index photos_event_idx on public.photos (event_id, created_at);
alter table public.events add constraint events_cover_fk foreign key (cover_photo_id) references public.photos (id) on delete set null;

-- ---------- Rate limiting (login, signup) ----------
create table public.rate_limits (
  key          text primary key,
  window_start timestamptz not null,
  hits         int not null
);

-- =====================================================================
-- Helper functions
-- =====================================================================
create or replace function public.is_active_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active');
$$;

create or replace function public.is_founder() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active' and role = 'founder');
$$;

-- Seats taken by confirmed signups (each signup = 1 + optional guest).
create or replace function public.seats_taken(p_event uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(1 + (guest_name is not null)::int), 0)::int
  from signups where event_id = p_event and status = 'confirmed';
$$;

-- Returns true when the key is still under the limit, and counts the hit.
create or replace function public.hit_rate_limit(p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = public as $$
declare r rate_limits;
begin
  select * into r from rate_limits where key = p_key for update;
  if not found or r.window_start < now() - make_interval(secs => p_window_seconds) then
    insert into rate_limits (key, window_start, hits) values (p_key, now(), 1)
      on conflict (key) do update set window_start = now(), hits = 1;
    return true;
  end if;
  update rate_limits set hits = hits + 1 where key = p_key;
  return r.hits + 1 <= p_max;
end $$;

-- New auth user -> profile. The first account ever, or one created by
-- the setup script, is promoted by scripts/create-founder.ts.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, nickname)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data ->> 'full_name', ''),
          coalesce(new.raw_user_meta_data ->> 'nickname', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Members may edit their profile but never their own role or status.
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- 'litas.trusted' is set only inside security-definer functions (e.g. redeem_invite)
  if auth.uid() is not null and not is_founder() and coalesce(current_setting('litas.trusted', true), '') <> 'on' then
    if new.role <> old.role or new.status <> old.status or new.email <> old.email then
      raise exception 'not_allowed' using errcode = '42501';
    end if;
  end if;
  -- a founder cannot demote or disable herself (avoids a group with no founder)
  if auth.uid() = old.id and old.status = 'active' and (new.role <> old.role or new.status <> old.status) then
    raise exception 'cannot_change_self' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger events_touch before update on public.events for each row execute function public.touch_updated_at();
create trigger signups_touch before update on public.signups for each row execute function public.touch_updated_at();

-- Use an invite code at registration: returns true and activates the profile.
create or replace function public.redeem_invite(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare inv invites;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  select * into inv from invites where code = upper(trim(p_code)) for update;
  if not found or inv.uses >= inv.max_uses or (inv.expires_at is not null and inv.expires_at < now()) then
    return false;
  end if;
  update invites set uses = uses + 1 where code = inv.code;
  perform set_config('litas.trusted', 'on', true);
  update profiles set status = 'active' where id = auth.uid() and status = 'pending';
  perform set_config('litas.trusted', '', true);
  return true;
end $$;

-- =====================================================================
-- Signup logic (atomic: the event row is locked while seats are counted)
-- =====================================================================

-- Promote people from the waiting list, first come first served, while the
-- FIRST person in line fits. Strict order: nobody skips the queue.
-- Returns the user ids that were promoted (to notify them).
create or replace function public.promote_waitlist(p_event uuid) returns setof uuid
language plpgsql security definer set search_path = public as $$
declare
  ev events; s signups; free int;
begin
  select * into ev from events where id = p_event for update;
  if ev.max_participants is null then
    return query update signups set status = 'confirmed', queued_at = null
      where event_id = p_event and status = 'waitlist' returning user_id;
    return;
  end if;
  loop
    free := ev.max_participants - seats_taken(p_event);
    select * into s from signups where event_id = p_event and status = 'waitlist'
      order by queued_at, created_at limit 1;
    exit when not found or (1 + (s.guest_name is not null)::int) > free;
    update signups set status = 'confirmed', queued_at = null where id = s.id;
    return next s.user_id;
  end loop;
end $$;

-- Sign up (or change an existing signup) for the current member.
-- Returns the resulting status: 'confirmed' or 'waitlist'.
create or replace function public.upsert_signup(
  p_event uuid, p_guest_name text, p_lunch boolean, p_guest_lunch boolean, p_notes text
) returns public.signup_status
language plpgsql security definer set search_path = public as $$
declare
  ev events; cur signups; had boolean; need int; free int; guest text; result signup_status;
begin
  if not is_active_member() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into ev from events where id = p_event for update;
  if not found or ev.status <> 'published' then raise exception 'event_closed' using errcode = 'P0001'; end if;
  if now() >= coalesce(ev.signup_deadline, ev.starts_at) then raise exception 'deadline_passed' using errcode = 'P0001'; end if;

  guest := nullif(trim(coalesce(p_guest_name, '')), '');
  need := 1 + (guest is not null)::int;
  select * into cur from signups where event_id = p_event and user_id = auth.uid();
  had := found;

  -- lunch only exists for rides
  if ev.type <> 'ride' then p_lunch := false; p_guest_lunch := false; end if;
  if guest is null then p_guest_lunch := false; end if;

  if ev.max_participants is null then
    result := 'confirmed';
  elsif had and cur.status = 'confirmed' then
    -- already in: the seat she holds is hers; check only the extra seat
    free := ev.max_participants - seats_taken(p_event) + (1 + (cur.guest_name is not null)::int);
    if need > free then raise exception 'no_room_for_guest' using errcode = 'P0001'; end if;
    result := 'confirmed';
  else
    free := ev.max_participants - seats_taken(p_event);
    -- nobody jumps the queue: if someone is waiting, new people wait too
    if need <= free and not exists (select 1 from signups where event_id = p_event and status = 'waitlist' and user_id <> auth.uid()) then
      result := 'confirmed';
    else
      result := 'waitlist';
    end if;
  end if;

  insert into signups (event_id, user_id, status, guest_name, lunch, guest_lunch, notes, queued_at)
  values (p_event, auth.uid(), result, guest, coalesce(p_lunch, false), coalesce(p_guest_lunch, false),
          left(coalesce(p_notes, ''), 300), case when result = 'waitlist' then now() end)
  on conflict (event_id, user_id) do update set
    status = excluded.status, guest_name = excluded.guest_name, lunch = excluded.lunch,
    guest_lunch = excluded.guest_lunch, notes = excluded.notes,
    queued_at = case when excluded.status = 'waitlist'
                     then coalesce(case when signups.status = 'waitlist' then signups.queued_at end, now())
                     end;
  -- removing a guest may free a seat
  if had and cur.status = 'confirmed' and cur.guest_name is not null and guest is null then
    perform promote_waitlist(p_event);
  end if;
  return result;
end $$;

-- Cancel the current member's signup; returns promoted user ids.
create or replace function public.cancel_signup(p_event uuid) returns setof uuid
language plpgsql security definer set search_path = public as $$
declare ev events;
begin
  if not is_active_member() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into ev from events where id = p_event for update;
  if not found then raise exception 'event_closed' using errcode = 'P0001'; end if;
  if now() >= coalesce(ev.signup_deadline, ev.starts_at) then raise exception 'deadline_passed' using errcode = 'P0001'; end if;
  update signups set status = 'cancelled', queued_at = null where event_id = p_event and user_id = auth.uid();
  return query select * from promote_waitlist(p_event);
end $$;

-- Founder removes someone from the list (also after the deadline).
create or replace function public.founder_remove_signup(p_signup uuid) returns setof uuid
language plpgsql security definer set search_path = public as $$
declare ev_id uuid;
begin
  if not is_founder() then raise exception 'not_allowed' using errcode = '42501'; end if;
  update signups set status = 'cancelled', queued_at = null where id = p_signup returning event_id into ev_id;
  if ev_id is null then return; end if;
  return query select * from promote_waitlist(ev_id);
end $$;

-- Founder changes the max: more seats -> promote people.
create or replace function public.after_event_capacity_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.max_participants is distinct from old.max_participants then
    perform promote_waitlist(new.id);
  end if;
  return new;
end $$;
create trigger events_capacity after update of max_participants on public.events
  for each row execute function public.after_event_capacity_change();

-- =====================================================================
-- Views used by the pages (no phone numbers, no emails)
-- =====================================================================
create or replace view public.members_public with (security_invoker = false) as
  select id, full_name, nickname, avatar_path, bike_model, role
  from public.profiles where status = 'active' and public.is_active_member();

create or replace view public.participants with (security_invoker = false) as
  select s.id, s.event_id, s.user_id, s.status, s.guest_name, s.lunch, s.guest_lunch,
         case when public.is_founder() or s.user_id = auth.uid() then s.notes else '' end as notes,
         s.queued_at, s.created_at, p.full_name, p.nickname, p.avatar_path, p.bike_model
  from public.signups s join public.profiles p on p.id = s.user_id
  where public.is_active_member() and s.status <> 'cancelled';

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles    enable row level security;
alter table public.invites     enable row level security;
alter table public.events      enable row level security;
alter table public.event_stops enable row level security;
alter table public.signups     enable row level security;
alter table public.photos      enable row level security;
alter table public.rate_limits enable row level security;  -- no policies: only security-definer functions

-- profiles: self or founders read everything; members read others via members_public
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_founder());
create policy profiles_update_self on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_founder on public.profiles for update using (public.is_founder());
create policy profiles_delete_self on public.profiles for delete using (id = auth.uid() or public.is_founder());

create policy invites_founder on public.invites for all using (public.is_founder()) with check (public.is_founder());

create policy events_select on public.events for select
  using (public.is_founder() or (public.is_active_member() and status <> 'draft'));
create policy events_write on public.events for all using (public.is_founder()) with check (public.is_founder());

create policy stops_select on public.event_stops for select using (
  exists (select 1 from public.events e where e.id = event_id and (public.is_founder() or (public.is_active_member() and e.status <> 'draft'))));
create policy stops_write on public.event_stops for all using (public.is_founder()) with check (public.is_founder());

-- signups: read own + founders; all writes go through the functions above
create policy signups_select on public.signups for select using (user_id = auth.uid() or public.is_founder());

-- photos: members see all photos; upload only to events they joined (confirmed)
create policy photos_select on public.photos for select using (public.is_active_member());
create policy photos_insert on public.photos for insert with check (
  user_id = auth.uid() and public.is_active_member() and (
    public.is_founder() or exists (
      select 1 from public.signups s join public.events e on e.id = s.event_id
      where s.event_id = photos.event_id and s.user_id = auth.uid() and s.status = 'confirmed'
        and e.starts_at <= now() + interval '1 day')));
create policy photos_delete on public.photos for delete using (user_id = auth.uid() or public.is_founder());

-- =====================================================================
-- Storage (bucket "photos", private: files are served with signed URLs)
-- Paths: {event_id}/{user_id}/{photo_id}.jpg and ..._thumb.jpg ; avatars/{user_id}.jpg
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy photos_bucket_read on storage.objects for select
  using (bucket_id = 'photos' and public.is_active_member());
create policy photos_bucket_insert on storage.objects for insert
  with check (bucket_id = 'photos' and public.is_active_member()
              and ((storage.foldername(name))[2] = auth.uid()::text
                   or ((storage.foldername(name))[1] = 'avatars' and storage.filename(name) like auth.uid()::text || '%')));
create policy photos_bucket_delete on storage.objects for delete
  using (bucket_id = 'photos' and ((storage.foldername(name))[2] = auth.uid()::text or public.is_founder()
         or ((storage.foldername(name))[1] = 'avatars' and storage.filename(name) like auth.uid()::text || '%')));

-- Grants for the API roles
grant execute on function public.upsert_signup, public.cancel_signup, public.founder_remove_signup,
  public.redeem_invite, public.is_active_member, public.is_founder, public.seats_taken to authenticated;
revoke execute on function public.hit_rate_limit, public.promote_waitlist from public, anon, authenticated;
grant select on public.members_public, public.participants to authenticated;
