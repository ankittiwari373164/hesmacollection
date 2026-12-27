import { NextResponse } from "next/server";
import { supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { buildOrder, saveOrder, OrderError } from "@/lib/orders";
import { customerId } from "@/lib/customerAuth";
import { keyId } from "@/lib/razorpay";

const fail = (message, status, extra) => NextResponse.json({ ok: false, message, ...extra }, { status });

/** Places an order. For online payment it also returns what Razorpay's window needs. */
export async function POST(req) {
  if (!supabaseAdminEnabled) return fail("Orders are not set up yet. Please contact us.", 501);
  const body = await req.json().catch(() => ({}));
  try {
    const row = await buildOrder(body);
    // Never charge a different amount from the one on the customer's screen.
    if (Number(body.expectedTotal) !== row.total) return fail("A price or offer has changed. Please check the new total and try again.", 409, { refresh: true });
    if (row.payment_method === "online" && row.total < 1) return fail("This order has nothing to pay online. Please choose Cash on Delivery.", 400);
    const { order, rzp } = await saveOrder({ ...row, user_id: await customerId(req) });
    return NextResponse.json({ ok: true, order, payment: rzp && { keyId, orderId: rzp.id, amount: rzp.amount, currency: rzp.currency } });
  } catch (e) {
    if (e instanceof OrderError) return fail(e.message, 400);
    console.error("Order failed:", e.message);
    return fail("We could not place your order. You have not been charged. Please try again.", 502);
  }
}
