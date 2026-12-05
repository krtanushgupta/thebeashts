-- ============================================================================
-- THE BEASHTS: FEST CASINO NIGHT — SUPABASE POSTGRES SCHEMA & RLS POLICIES
-- ============================================================================
-- Run this SQL in your Supabase SQL Editor to provision all tables,
-- Row Level Security (RLS) rules, atomic RPCs, and Realtime publications.

create extension if not exists "pgcrypto";

-- 1. Profiles (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  player_code text unique not null,
  display_name text not null check (char_length(display_name) >= 2),
  email text not null,
  house_title text not null default 'Fest Entrant',
  status text not null default 'active' check (status in ('active', 'vip', 'suspended')),
  created_at timestamptz not null default now()
);

-- 2. Admin Roles (strict RBAC separation)
create table if not exists public.admin_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin', 'pit_director')),
  granted_at timestamptz not null default now()
);

-- 3. Chip Balances (never directly writable by clients!)
create table if not exists public.chip_balances (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance integer not null default 2500 check (balance >= 0),
  wins integer not null default 0 check (wins >= 0),
  games_played integer not null default 0 check (games_played >= 0),
  biggest_win integer not null default 0 check (biggest_win >= 0),
  updated_at timestamptz not null default now()
);

-- 4. Platform Settings (configurable starting chips, etc.)
create table if not exists public.platform_settings (
  id text primary key default 'global',
  starting_chips integer not null default 2500 check (starting_chips >= 100),
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id, starting_chips)
values ('global', 2500)
on conflict (id) do nothing;

-- 5. Casino Games Catalog
create table if not exists public.casino_games (
  slug text primary key,
  title text not null,
  subtitle text not null,
  rules_summary text not null,
  payout_highlight text not null
);

-- 6. Casino Tables
create table if not exists public.casino_tables (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  game_slug text not null references public.casino_games(slug),
  min_bet integer not null check (min_bet > 0),
  max_bet integer not null check (max_bet >= min_bet),
  max_players integer not null check (max_players between 1 and 12),
  status text not null default 'open' check (status in ('open', 'occupied', 'maintenance')),
  dealer_name text not null default 'Croupier Rhea',
  created_at timestamptz not null default now()
);

-- 7. Table Participation (prevents over-capacity via trigger/RPC)
create table if not exists public.table_participation (
  table_id uuid not null references public.casino_tables(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (table_id, user_id)
);

-- 8. Game History / Chip Ledger
create table if not exists public.game_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_slug text not null,
  table_name text not null,
  wager integer not null default 0,
  delta integer not null,
  balance_after integer not null,
  outcome text not null check (outcome in ('win', 'loss', 'push', 'credit')),
  summary text not null,
  created_at timestamptz not null default now()
);

-- 9. Interview Questions & Answers (Drop 3: Hire or Fire)
create table if not exists public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  prompt text not null,
  difficulty text not null default 'normal' check (difficulty in ('easy', 'normal', 'hard')),
  answers jsonb not null, -- array of { text, tier: 'witty' | 'safe' | 'cringe', reaction }
  created_at timestamptz not null default now()
);

-- 10. Player Interview Records
create table if not exists public.interview_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  player_name text not null,
  outcome text not null check (outcome in ('hired', 'fired')),
  difficulty text not null,
  final_confidence integer not null,
  final_patience integer not null,
  era text not null default 'now',
  created_at timestamptz not null default now()
);

-- Leaderboard View
create or replace view public.leaderboard_view as
select
  p.id,
  p.player_code,
  p.display_name,
  p.house_title,
  p.status,
  cb.balance as chips,
  cb.wins,
  cb.games_played,
  case when cb.games_played > 0 then round((cb.wins::numeric / cb.games_played) * 100) else 0 end as win_rate
from public.profiles p
join public.chip_balances cb on cb.user_id = p.id
where p.status <> 'suspended'
order by cb.balance desc;

-- Helper: Check Admin Role
create or replace function public.is_admin(uid uuid)
returns boolean language sql security definer stable as $$
  select exists(select 1 from public.admin_roles where user_id = uid);
$$;

-- Trigger: Auto-create profile & starting chips on new auth.user signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
declare
  start_chips integer;
  code_num integer;
begin
  select starting_chips into start_chips from public.platform_settings where id = 'global';
  if start_chips is null then start_chips := 2500; end if;
  code_num := 2000 + floor(random() * 7900)::int;

  insert into public.profiles (id, player_code, display_name, email)
  values (
    new.id,
    'BSH-' || code_num,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    new.email
  );

  insert into public.chip_balances (user_id, balance)
  values (new.id, start_chips);

  insert into public.game_history (user_id, game_slug, table_name, wager, delta, balance_after, outcome, summary)
  values (new.id, 'treasury', 'The Beashts Treasury', 0, start_chips, start_chips, 'credit', 'Opening Fest Casino Night chip allocation');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Atomic Table Join RPC (prevents capacity overflow under concurrency)
create or replace function public.join_casino_table(p_table_id uuid)
returns void language plpgsql security definer as $$
declare
  v_uid uuid := auth.uid();
  v_max integer;
  v_curr integer;
  v_status text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;

  select max_players, status into v_max, v_status
  from public.casino_tables where id = p_table_id for update;

  if v_status = 'maintenance' then raise exception 'Table is in maintenance'; end if;

  delete from public.table_participation where user_id = v_uid and table_id <> p_table_id;

  if not exists (select 1 from public.table_participation where table_id = p_table_id and user_id = v_uid) then
    select count(*) into v_curr from public.table_participation where table_id = p_table_id;
    if v_curr >= v_max then raise exception 'Table is at full capacity'; end if;
    insert into public.table_participation (table_id, user_id) values (p_table_id, v_uid);
  end if;
end;
$$;

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.chip_balances enable row level security;
alter table public.casino_tables enable row level security;
alter table public.table_participation enable row level security;
alter table public.game_history enable row level security;
alter table public.interview_questions enable row level security;
alter table public.interview_records enable row level security;

-- Policies: Profiles
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Own update profile" on public.profiles for update using (auth.uid() = id);
create policy "Admin manage profiles" on public.profiles for all using (public.is_admin(auth.uid()));

-- Policies: Chip Balances (Read allowed for leaderboard, direct client writes BLOCKED)
create policy "Read chip balances" on public.chip_balances for select using (true);
create policy "Admin update balances" on public.chip_balances for all using (public.is_admin(auth.uid()));

-- Policies: Casino Tables & Participation
create policy "Read tables" on public.casino_tables for select using (true);
create policy "Admin manage tables" on public.casino_tables for all using (public.is_admin(auth.uid()));
create policy "Read participation" on public.table_participation for select using (true);
create policy "Leave own seat" on public.table_participation for delete using (auth.uid() = user_id);

-- Policies: Game History
create policy "Read own or admin history" on public.game_history for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- Policies: Interview Questions & Records
create policy "Read interview questions" on public.interview_questions for select using (true);
create policy "Admin manage interview questions" on public.interview_questions for all
  using (public.is_admin(auth.uid()));
create policy "Read own interview records" on public.interview_records for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "Insert own interview records" on public.interview_records for insert
  with check (auth.uid() = user_id or user_id is null);

-- 11. Feedback Ledger (Drop 5: encoded "rating;timestamp;photo;comment" user reviews)
create table if not exists public.feedback_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  raw_record text not null,
  created_at timestamptz not null default now()
);

alter table public.feedback_ledger enable row level security;

create policy "Public read feedback ledger" on public.feedback_ledger for select using (true);
create policy "Authenticated insert feedback ledger" on public.feedback_ledger for insert
  with check (auth.uid() = user_id or user_id is null);
create policy "Admin manage feedback ledger" on public.feedback_ledger for all
  using (public.is_admin(auth.uid()));

-- Enable Realtime on live tables, balances, participation, and feedback ledger
alter publication supabase_realtime add table public.casino_tables;
alter publication supabase_realtime add table public.table_participation;
alter publication supabase_realtime add table public.chip_balances;
alter publication supabase_realtime add table public.feedback_ledger;

