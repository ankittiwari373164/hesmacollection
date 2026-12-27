-- Run once in Supabase before deploying. Safe to run again.
-- Remembers when a reset email was last sent to an address, so nobody can
-- flood a customer with them. Addresses are stored scrambled.
create table if not exists password_reset_requests (
  email_hash text primary key,
  sent_at    timestamptz not null default now()
);
alter table password_reset_requests enable row level security;
revoke all on table password_reset_requests from anon, authenticated;
