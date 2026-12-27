import { NextResponse } from "next/server";
import { supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { razorpayEnabled, webhookEnabled, webhookSignatureOk } from "@/lib/razorpay";
import { confirmPayment } from "@/lib/orders";
import { sendOrderEmails } from "@/lib/orderEmails";

const EVENTS = ["payment.authorized", "payment.captured", "order.paid"];

/**
 * Razorpay calls this itself, so an order is confirmed even if the customer
 * closes the browser right after paying.
 */
export async function POST(req) {
  if (!razorpayEnabled || !webhookEnabled || !supabaseAdminEnabled) return NextResponse.json({ ok: false }, { status: 501 });
  const raw = await req.text(); // the signature covers the exact bytes
  if (!webhookSignatureOk(raw, req.headers.get("x-razorpay-signature"))) return NextResponse.json({ ok: false }, { status: 400 });

  const event = JSON.parse(raw);
  const payment = event.payload?.payment?.entity;
  if (!EVENTS.includes(event.event) || !payment?.order_id) return NextResponse.json({ ok: true, ignored: true });
  try {
    const order = await confirmPayment(payment.order_id, payment.id);
    if (order) await sendOrderEmails(order.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Webhook:", e.message);
    return NextResponse.json({ ok: false }, { status: 500 }); // Razorpay will try again
  }
}
