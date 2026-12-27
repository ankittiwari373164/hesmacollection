import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseAdminEnabled } from "@/lib/supabaseAdmin";

/**
 * Looks up one order. It takes both the order number and the email used at
 * checkout, and never returns the name, phone number or address.
 */
export async function POST(req) {
  if (!supabaseAdminEnabled) return NextResponse.json({ ok: false }, { status: 501 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "").trim().replace(/^#/, "").toUpperCase();
  const email = String(body.email || "").trim().toLowerCase();
  const notFound = () => NextResponse.json({ ok: false, message: "No order found with those details. Please check and try again." }, { status: 404 });
  if (!/^HES\d{6}$/.test(id) || !email) return notFound();

  const { data, error } = await supabaseAdmin.from("orders").select("id,status,payment_status,payment_method,items,total,created_at,shipping").eq("id", id).maybeSingle();
  if (error) {
    console.error("Track order:", error.message);
    return NextResponse.json({ ok: false, message: "We could not look that up. Please try again." }, { status: 502 });
  }
  // The same answer for a wrong number and a wrong email.
  if (!data || String(data.shipping?.email || "").trim().toLowerCase() !== email) return notFound();
  return NextResponse.json({
    ok: true,
    order: {
      id: data.id, status: data.status, paymentStatus: data.payment_status, paymentMethod: data.payment_method,
      total: data.total, createdAt: data.created_at,
      items: data.items.map(({ productId, name, price, qty }) => ({ productId, name, price, qty })),
    },
  });
}
