-- Chạy sau 002_data.sql
alter table profiles
  add column if not exists font text default 'be-vietnam',
  add column if not exists font_scale smallint default 100,
  add column if not exists background text default 'none',
  add column if not exists bg_dim smallint default 35,
  add column if not exists weekly_report boolean default true;

-- Cho phép các loại thông báo mới
alter table notifications drop constraint if exists notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
  ('daily_reminder','bill_due','budget_80','budget_100','goal_done','pet_hungry','pet_sleep','weekly'));

create table pets (
  id uuid primary key, user_id uuid not null unique references profiles on delete cascade,
  name text not null, species text not null, xp int not null default 0, coins int not null default 0,
  streak int not null default 0, best_streak int not null default 0, last_log_day text, reward_day text, reward_count int not null default 0,
  hunger real not null default 80, hunger_at timestamptz not null default now(),
  happy real not null default 80, happy_at timestamptz not null default now(),
  rested_at timestamptz not null default now(), nap_until timestamptz, awake_until timestamptz,
  bedtime text not null default '22:30', wake_time text not null default '06:30', remind boolean not null default true,
  owned jsonb not null default '[]', equipped text, log jsonb not null default '[]', created_at timestamptz default now());
alter table pets enable row level security;
create policy "own rows" on pets for all using (user_id = auth.uid()) with check (user_id = auth.uid());
