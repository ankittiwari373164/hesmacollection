import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { supabaseAdmin, supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { orderFromRow } from "@/lib/mappers";
import { adminEmails, sendEmail } from "@/lib/email";
import { AWAITING } from "@/lib/payment";
import { customerStatus } from "@/lib/emailTemplates";

const STATUSES = ["Placed", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ ok: false, message: "Please log in again." }, { status: 401 });
  if (!supabaseAdminEnabled) return NextResponse.json({ ok: false, message: "Supabase not configured" }, { status: 501 });
  const { data, error } = await supabaseAdmin.from("orders").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 502 });
  return NextResponse.json({ ok: true, orders: data.map(orderFromRow) }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req) {
  if (!(await isAdminRequest())) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  if (!supabaseAdminEnabled) return NextResponse.json({ ok: false, message: "Supabase not configured" }, { status: 501 });
  const { id, status } = await req.json();
  if (!STATUSES.includes(status)) return NextResponse.json({ ok: false, message: "Unknown status" }, { status: 400 });

  // Matches only if the status really changes, so a repeat never emails twice.
  const { data, error } = await supabaseAdmin.from("orders").update({ status }).eq("id", id).neq("status", status).neq("payment_status", AWAITING).select().maybeSingle();
  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ ok: true, email: "none" });

  const order = orderFromRow(data);
  const mail = customerStatus(order);
  if (!mail) return NextResponse.json({ ok: true, data, email: "none" });
  const sent = await sendEmail({ to: order.shipping.email, ...mail, replyTo: adminEmails[0] });
  return NextResponse.json({ ok: true, data, email: sent.ok ? "sent" : "failed", message: sent.message });
}
