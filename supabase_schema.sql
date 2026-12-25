-- Unified Supabase Postgres Schema for TYPING WARRIOR (Website + Windows Desktop App)
-- Safe to re-run (uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS / CREATE OR REPLACE).
-- Run this SQL in your Supabase Dashboard -> SQL Editor.

create table if not exists public.player_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  coins bigint not null default 0 check (coins >= 0),
  record_version bigint not null default 1,
  save_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.player_profiles
  add column if not exists record_version bigint not null default 1;

create table if not exists public.claimed_level_rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  level_num integer not null check (level_num >= 1),
  coins_awarded integer not null check (coins_awarded >= 0),
  claimed_at timestamptz not null default now(),
  primary key (user_id, level_num)
);

create table if not exists public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  client_tx_id text,
  user_id uuid not null references auth.users(id) on delete cascade,
  tx_type text not null check (tx_type in ('earn', 'spend')),
  amount integer not null check (amount > 0),
  source text not null,
  level_num integer,
  label text not null,
  created_at timestamptz not null default now()
);

alter table public.coin_transactions
  add column if not exists client_tx_id text;

create unique index if not exists idx_coin_tx_user_client_id
  on public.coin_transactions (user_id, client_tx_id)
  where client_tx_id is not null;

-- Centralized shared game configuration table (single source of truth for Web + Windows!)
create table if not exists public.game_config (
  id text primary key,
  version text not null default '2.1.0',
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.player_profiles enable row level security;
alter table public.claimed_level_rewards enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.game_config enable row level security;

drop policy if exists "own profile" on public.player_profiles;
create policy "own profile" on public.player_profiles for all using (auth.uid() = id);

drop policy if exists "own claimed rewards" on public.claimed_level_rewards;
create policy "own claimed rewards" on public.claimed_level_rewards for select using (auth.uid() = user_id);

drop policy if exists "own coin tx" on public.coin_transactions;
create policy "own coin tx" on public.coin_transactions for select using (auth.uid() = user_id);

drop policy if exists "public read game config" on public.game_config;
create policy "public read game config" on public.game_config for select using (true);

-- Atomic RPC preventing duplicate/concurrent one-time level coin claims server-side!
create or replace function public.claim_level_reward_atomic(p_level integer, p_amount integer)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_inserted integer := 0;
  v_new_coins bigint;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_level < 1 or p_amount < 0 then
    raise exception 'Invalid reward parameters';
  end if;

  insert into public.claimed_level_rewards (user_id, level_num, coins_awarded)
  values (v_uid, p_level, p_amount)
  on conflict (user_id, level_num) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    select coins into v_new_coins from public.player_profiles where id = v_uid;
    return jsonb_build_object('claimed', false, 'awarded', 0, 'coins', coalesce(v_new_coins, 0));
  end if;

  update public.player_profiles
  set coins = coins + p_amount, record_version = record_version + 1, updated_at = now()
  where id = v_uid
  returning coins into v_new_coins;

  insert into public.coin_transactions (user_id, client_tx_id, tx_type, amount, source, level_num, label)
  values (v_uid, 'lvl_clear_' || p_level, 'earn', p_amount, 'level_first_clear', p_level, 'Level ' || p_level || ' First Clear')
  on conflict (user_id, client_tx_id) where client_tx_id is not null do nothing;

  return jsonb_build_object('claimed', true, 'awarded', p_amount, 'coins', coalesce(v_new_coins, 0));
end;
$$;

-- Versioned idempotent profile sync RPC (prevents older offline devices overwriting newer cloud data)
create or replace function public.sync_profile_versioned(
  p_username text,
  p_coins bigint,
  p_expected_version bigint,
  p_save_data jsonb
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_current record;
  v_next_version bigint;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_coins < 0 then
    raise exception 'Coin balance cannot be negative';
  end if;

  select * into v_current from public.player_profiles where id = v_uid for update;
  if not found then
    insert into public.player_profiles (id, username, coins, record_version, save_data, updated_at)
    values (v_uid, coalesce(p_username, 'Warrior'), p_coins, 1, coalesce(p_save_data, '{}'::jsonb), now());
    return jsonb_build_object('applied', true, 'conflict', false, 'record_version', 1, 'coins', p_coins);
  end if;

  if p_expected_version < v_current.record_version then
    return jsonb_build_object(
      'applied', false,
      'conflict', true,
      'record_version', v_current.record_version,
      'coins', v_current.coins,
      'save_data', v_current.save_data
    );
  end if;

  v_next_version := v_current.record_version + 1;
  update public.player_profiles
  set username = coalesce(p_username, v_current.username),
      coins = greatest(0, p_coins),
      record_version = v_next_version,
      save_data = coalesce(p_save_data, v_current.save_data),
      updated_at = now()
  where id = v_uid;

  return jsonb_build_object('applied', true, 'conflict', false, 'record_version', v_next_version, 'coins', greatest(0, p_coins));
end;
$$;

-- Seed default shared balance configuration row
insert into public.game_config (id, version, config)
values (
  'default',
  '2.1.0',
  '{"startingCoins":0,"baseLevelCoinReward":50,"perLevelCoinStep":50,"eliteInterval":5,"bossInterval":10,"legendaryInterval":25,"playerDamageCooldownSec":0.45,"enemyAdaptiveSpeedCap":3.4,"enemyMinTelegraphSec":0.24,"enemyArmoredCounterHits":3}'::jsonb
)
on conflict (id) do nothing;
