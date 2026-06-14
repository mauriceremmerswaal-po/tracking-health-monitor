create extension if not exists "pgcrypto";

create type connection_type as enum ('ga4', 'gtm', 'cookiebot');
create type finding_source as enum ('ga4', 'gtm', 'cookiebot', 'runtime');
create type finding_severity as enum ('critical', 'warning', 'info');
create type finding_status as enum ('open', 'acknowledged', 'resolved', 'false_positive');
create type check_run_status as enum ('running', 'success', 'partial_failure', 'failed');

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table connections (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  type connection_type not null,
  identifier text not null,
  expected_config jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table check_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status check_run_status not null default 'running',
  summary jsonb not null default '{}'::jsonb
);

create table findings (
  id uuid primary key default gen_random_uuid(),
  check_run_id uuid not null references check_runs(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  source finding_source not null,
  check_key text not null,
  severity finding_severity not null,
  title text not null,
  message text not null,
  detail jsonb not null default '{}'::jsonb,
  detail_hash text not null,
  remediation_hint text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  status finding_status not null default 'open',
  feedback_reason text,
  note text
);

create unique index findings_dedupe_idx
  on findings (client_id, check_key, detail_hash)
  where status in ('open', 'acknowledged');

create table suppressions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  check_key text not null,
  detail_hash text,
  reason text not null,
  created_by uuid,
  created_at timestamptz not null default now()
);

create index suppressions_lookup_idx
  on suppressions (client_id, check_key, detail_hash);
