-- SDE Prep OS: per-user persistent storage.
-- Every table is private to its owner via Row Level Security; the app only ever uses the
-- publishable (anon) key, so these policies are what keep one user's rows from another.
-- Safe to re-run: objects are created only if missing and policies are replaced.

-- ─── Shared: updated_at trigger ───────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── Plan, settings and projects (one row per user) ──────────────────────────
create table if not exists public.user_state (
  user_id       uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  state_version integer not null check (state_version >= 1),
  -- The 180-day plan, including its fixed start date and the generated schedule.
  plan          jsonb check (plan is null or jsonb_typeof(plan) = 'object'),
  settings      jsonb not null check (jsonb_typeof(settings) = 'object'),
  projects      jsonb not null default '[]'::jsonb check (jsonb_typeof(projects) = 'array'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ─── Learning progress: one row per tracked item (problem, chapter, topic, resource) ──
create table if not exists public.item_progress (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  track_key  text not null check (char_length(track_key) between 1 and 100),
  item_id    text not null check (char_length(item_id) between 1 and 300),
  status     text not null check (status in (
               'Not Started', 'Attempted', 'Solved', 'Revisit', 'Revision Needed',
               'Learning', 'Practicing', 'Completed', 'Not Practiced', 'Practiced', 'Strong')),
  notes      text check (notes is null or char_length(notes) <= 50000),
  -- Remaining fields of the record (dates, attempts, minutes, approach, complexities, ...).
  record     jsonb not null default '{}'::jsonb check (jsonb_typeof(record) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, track_key, item_id)
);

-- ─── Daily logs: minutes per hour slot, marks and the day's note ─────────────
create table if not exists public.day_logs (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day        date not null,
  log        jsonb not null default '{}'::jsonb check (jsonb_typeof(log) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- ─── Tasks ───────────────────────────────────────────────────────────────────
create table if not exists public.tasks (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null check (char_length(id) between 1 and 100),
  title      text not null check (char_length(title) between 1 and 1000),
  date       date not null,
  subject    text not null default '' check (char_length(subject) <= 200),
  category   text not null default '' check (char_length(category) <= 200),
  priority   text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  done       boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists tasks_user_date_idx on public.tasks (user_id, date);

-- ─── Snapshot of a device's local data, taken before it is first synced ──────
-- Append-only from the app: users can add and read their own backups, never change them.
create table if not exists public.local_backups (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source     text not null default 'pre-sync' check (char_length(source) <= 50),
  payload    jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists local_backups_user_idx on public.local_backups (user_id, created_at desc);

-- ─── Triggers ────────────────────────────────────────────────────────────────
drop trigger if exists user_state_touch on public.user_state;
create trigger user_state_touch before update on public.user_state
  for each row execute function public.touch_updated_at();
drop trigger if exists item_progress_touch on public.item_progress;
create trigger item_progress_touch before update on public.item_progress
  for each row execute function public.touch_updated_at();
drop trigger if exists day_logs_touch on public.day_logs;
create trigger day_logs_touch before update on public.day_logs
  for each row execute function public.touch_updated_at();
drop trigger if exists tasks_touch on public.tasks;
create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();

-- ─── Row Level Security ──────────────────────────────────────────────────────
alter table public.user_state    enable row level security;
alter table public.item_progress enable row level security;
alter table public.day_logs      enable row level security;
alter table public.tasks         enable row level security;
alter table public.local_backups enable row level security;

-- Signed-out visitors get nothing; signed-in users only reach rows they own.
revoke all on public.user_state, public.item_progress, public.day_logs, public.tasks,
  public.local_backups from anon;
grant select, insert, update, delete on public.user_state, public.item_progress,
  public.day_logs, public.tasks to authenticated;
grant select, insert on public.local_backups to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['user_state', 'item_progress', 'day_logs', 'tasks'] loop
    execute format('drop policy if exists "own rows: select" on public.%I', t);
    execute format('drop policy if exists "own rows: insert" on public.%I', t);
    execute format('drop policy if exists "own rows: update" on public.%I', t);
    execute format('drop policy if exists "own rows: delete" on public.%I', t);
    execute format($p$create policy "own rows: select" on public.%I for select to authenticated
      using ((select auth.uid()) = user_id)$p$, t);
    execute format($p$create policy "own rows: insert" on public.%I for insert to authenticated
      with check ((select auth.uid()) = user_id)$p$, t);
    execute format($p$create policy "own rows: update" on public.%I for update to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)$p$, t);
    execute format($p$create policy "own rows: delete" on public.%I for delete to authenticated
      using ((select auth.uid()) = user_id)$p$, t);
  end loop;
end;
$$;

drop policy if exists "own backups: select" on public.local_backups;
drop policy if exists "own backups: insert" on public.local_backups;
create policy "own backups: select" on public.local_backups for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own backups: insert" on public.local_backups for insert to authenticated
  with check ((select auth.uid()) = user_id);
