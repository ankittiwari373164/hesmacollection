-- Lets the website send each order confirmation exactly once.
-- Run once in Supabase > SQL Editor. Safe to run again.
alter table orders add column if not exists confirmation_sent_at timestamptz;
