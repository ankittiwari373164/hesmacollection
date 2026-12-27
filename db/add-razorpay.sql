-- Step 1: run BEFORE deploying the Razorpay version of the website.
-- Safe to run again.
alter table orders add column if not exists confirmation_sent_at timestamptz;
alter table orders add column if not exists razorpay_order_id text;
alter table orders add column if not exists razorpay_payment_id text;
create unique index if not exists orders_razorpay_order_id_key on orders (razorpay_order_id);
