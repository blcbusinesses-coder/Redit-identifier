-- =============================================================
-- Reddit Lead Tool — Initial Database Schema
-- Run this in the Supabase SQL Editor:
--   https://supabase.com/dashboard/project/mksvsdkxvnqsjzxiwbvk/sql
-- =============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- -------------------------------------------------------------
-- 1. product_groups
-- -------------------------------------------------------------
create table if not exists product_groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  email       text not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 2. scan_results
-- -------------------------------------------------------------
create table if not exists scan_results (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references product_groups(id) on delete cascade,
  post_url      text not null,
  post_title    text,
  subreddit     text,
  drafted_reply text,
  scan_date     timestamptz not null default now()
);

create index if not exists idx_scan_results_group_id on scan_results(group_id);

-- -------------------------------------------------------------
-- 3. scan_logs
-- -------------------------------------------------------------
create table if not exists scan_logs (
  id                 uuid primary key default gen_random_uuid(),
  group_id           uuid not null references product_groups(id) on delete cascade,
  queries_generated  int not null default 0,
  hits_found         int not null default 0,
  email_sent         boolean not null default false,
  created_at         timestamptz not null default now()
);

create index if not exists idx_scan_logs_group_id on scan_logs(group_id);

-- -------------------------------------------------------------
-- Row Level Security (enable but allow all for now — tighten later)
-- -------------------------------------------------------------
alter table product_groups enable row level security;
alter table scan_results    enable row level security;
alter table scan_logs       enable row level security;

-- Permissive policies (replace with user-scoped policies when auth is added)
create policy "allow_all_product_groups" on product_groups for all using (true);
create policy "allow_all_scan_results"   on scan_results   for all using (true);
create policy "allow_all_scan_logs"      on scan_logs      for all using (true);
