import { NextResponse } from "next/server";
import { supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { checkoutSignatureOk, razorpayEnabled } from "@/lib/razorpay";
import { confirmPayment } from "@/lib/orders";

/** The browser comes here straight after the customer pays. */
export async function POST(req) {
  if (!razorpayEnabled || !supabaseAdminEnabled) return NextResponse.json({ ok: false }, { status: 501 });
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = await req.json().catch(() => ({}));
  if (!checkoutSignatureOk(orderId, paymentId, signature)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const order = await confirmPayment(orderId, paymentId);
    return order ? NextResponse.json({ ok: true, order }) : NextResponse.json({ ok: false }, { status: 404 });
  } catch (e) {
    console.error("Payment not confirmed yet:", e.message);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
