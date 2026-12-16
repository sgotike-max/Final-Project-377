-- Run in the Supabase SQL Editor. This app uses a server-side service role only.
create table if not exists public.saved_colleges (
 list_id text not null check (list_id ~ '^[a-fA-F0-9]{32}$'),
 school_id bigint not null,
 school jsonb not null,
 created_at timestamptz not null default now(),
 primary key (list_id, school_id)
);
alter table public.saved_colleges enable row level security;
-- No browser-access policies: access is through the Node backend only.
revoke all on public.saved_colleges from anon, authenticated;
grant select, insert, update, delete on public.saved_colleges to service_role;
