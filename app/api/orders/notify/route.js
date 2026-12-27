import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { orderFromRow } from "@/lib/mappers";
import { emailEnabled, adminEmails, sendEmail } from "@/lib/email";
import { customerConfirmation, adminNewOrder } from "@/lib/emailTemplates";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Called by the browser right after an order is saved. It only takes an order
 * number: everything in the emails is read from the database. Each order is
 * claimed first, so calling this again never sends a second email.
 */
export async function POST(req) {
  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== "string" || !/^HES\d{6}$/.test(id)) return NextResponse.json({ ok: false }, { status: 400 });
  if (!supabaseAdminEnabled || !emailEnabled) return NextResponse.json({ ok: false, message: "Email is not set up." }, { status: 501 });

  const { data: row, error } = await supabaseAdmin
    .from("orders")
    .update({ confirmation_sent_at: new Date().toISOString() })
    .eq("id", id)
    .is("confirmation_sent_at", null)
    .gt("created_at", new Date(Date.now() - DAY).toISOString())
    .select()
    .maybeSingle();
  if (error) {
    console.error("Order email: could not claim the order. Has db/add-order-emails.sql been run?", error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  if (!row) return NextResponse.json({ ok: false, message: "Already sent, or no such order." }, { status: 409 });

  const order = await withRealNames(orderFromRow(row));
  const [customer, admin] = await Promise.all([
    sendEmail({ to: order.shipping.email, ...customerConfirmation(order), replyTo: adminEmails[0] }),
    sendEmail({ to: adminEmails, ...adminNewOrder(order) }),
  ]);
  // Nothing went out, so let a later attempt try again.
  if (!customer.ok && !admin.ok) await supabaseAdmin.from("orders").update({ confirmation_sent_at: null }).eq("id", id);
  return NextResponse.json({ ok: customer.ok });
}

/** Product names come from the catalogue, not from what the browser sent. */
async function withRealNames(order) {
  const ids = order.items.map((i) => i.productId).filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const { data } = await supabaseAdmin.from("products").select("id,name").in("id", ids);
  const names = Object.fromEntries((data || []).map((p) => [p.id, p.name]));
  return { ...order, items: order.items.map((i) => ({ ...i, name: names[i.productId] || "Item" })) };
}
