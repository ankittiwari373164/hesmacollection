-- Makes customer orders private. Run this AFTER deploying the website version
-- that comes with it: older versions read orders from the browser.
-- It replaces lock-order-writes.sql. Safe to run again.

alter table orders enable row level security;

-- Remove every public rule on the orders table, whatever it is called.
do $$
declare rule record;
begin
  for rule in select policyname from pg_policies where schemaname = 'public' and tablename = 'orders' loop
    execute format('drop policy %I on public.orders', rule.policyname);
  end loop;
end $$;

-- And take away the browser keys' access altogether. The website's own server
-- uses the service role key, which is not affected.
revoke all on table public.orders from anon, authenticated;

-- Should show: 0
select count(*) as public_rules_left from pg_policies where schemaname = 'public' and tablename = 'orders';
