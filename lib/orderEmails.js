import { supabaseAdmin } from "./supabaseAdmin";
import { orderFromRow } from "./mappers";
import { adminEmails, sendEmail } from "./email";
import { customerConfirmation, adminNewOrder } from "./emailTemplates";
import { AWAITING } from "./payment";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Emails the customer and the admin about a new order, once. The order is
 * claimed first, so the browser and the Razorpay webhook can both ask safely.
 * An online order that isn't paid yet is never emailed.
 */
export async function sendOrderEmails(id) {
  const { data: row, error } = await supabaseAdmin
    .from("orders")
    .update({ confirmation_sent_at: new Date().toISOString() })
    .eq("id", id)
    .is("confirmation_sent_at", null)
    .neq("payment_status", AWAITING)
    .gt("created_at", new Date(Date.now() - DAY).toISOString())
    .select()
    .maybeSingle();
  if (error) {
    console.error("Order email: could not claim the order. Has db/add-order-emails.sql been run?", error.message);
    return { ok: false };
  }
  if (!row) {
    const { data } = await supabaseAdmin.from("orders").select("confirmation_sent_at").eq("id", id).maybeSingle();
    return { ok: Boolean(data?.confirmation_sent_at) }; // someone else already sent it
  }

  const order = await withRealNames(orderFromRow(row));
  const [customer, admin] = await Promise.all([
    sendEmail({ to: order.shipping.email, ...customerConfirmation(order), replyTo: adminEmails[0] }),
    sendEmail({ to: adminEmails, ...adminNewOrder(order) }),
  ]);
  // Nothing went out, so let a later attempt try again.
  if (!customer.ok && !admin.ok) await supabaseAdmin.from("orders").update({ confirmation_sent_at: null }).eq("id", id);
  return { ok: customer.ok };
}

/** Product names come from the catalogue, not from what the browser sent. */
async function withRealNames(order) {
  const ids = order.items.map((i) => i.productId).filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const { data } = await supabaseAdmin.from("products").select("id,name").in("id", ids);
  const names = Object.fromEntries((data || []).map((p) => [p.id, p.name]));
  return { ...order, items: order.items.map((i) => ({ ...i, name: names[i.productId] || "Item" })) };
}
