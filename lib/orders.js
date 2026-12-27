import { supabaseAdmin } from "./supabaseAdmin";
import { orderFromRow, settingsFromRow } from "./mappers";
import { razorpay, razorpayEnabled, testMode } from "./razorpay";
import { AWAITING } from "./payment";

// Server only. The browser says what it wants to buy; everything about money
// is worked out here from the database.

/** A problem the customer can understand and act on. */
export class OrderError extends Error {}

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function readShipping(s = {}) {
  const out = {
    name: clean(s.name, 100), email: clean(s.email, 254), phone: clean(s.phone, 15), address1: clean(s.address1, 300),
    city: clean(s.city, 80), state: clean(s.state, 80), pincode: clean(s.pincode, 10),
  };
  if (Object.values(out).some((v) => !v)) throw new OrderError("Please fill in all shipping details.");
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(out.email)) throw new OrderError("Enter a valid email address.");
  if (!/^\d{10}$/.test(out.phone)) throw new OrderError("Enter a valid 10-digit phone number.");
  if (!/^\d{6}$/.test(out.pincode)) throw new OrderError("Enter a valid 6-digit pincode.");
  return out;
}

function readItems(items) {
  const qty = new Map();
  for (const i of Array.isArray(items) ? items.slice(0, 100) : []) {
    if (!UUID.test(i?.productId) || !Number.isInteger(i.qty) || i.qty < 1) throw new OrderError("Something in your bag is not valid. Please add it again.");
    qty.set(i.productId, (qty.get(i.productId) || 0) + i.qty);
  }
  if (!qty.size) throw new OrderError("Your bag is empty.");
  return qty;
}

/** Checks a request and returns the order as it should be saved (without an id). */
export async function buildOrder({ items, shipping, paymentMethod, coupon }) {
  const address = readShipping(shipping);
  const qty = readItems(items);
  const [products, settingsRow, couponRow] = await Promise.all([
    supabaseAdmin.from("products").select("id,name,price,stock,images").in("id", [...qty.keys()]),
    supabaseAdmin.from("settings").select("*").eq("id", 1).single(),
    coupon ? supabaseAdmin.from("coupons").select("*").eq("code", clean(coupon, 40).toUpperCase()).eq("active", true).maybeSingle() : { data: null },
  ]);
  if (products.error || settingsRow.error) throw new Error((products.error || settingsRow.error).message);
  const settings = settingsFromRow(settingsRow.data);

  if (paymentMethod === "cod" ? !settings.codEnabled : !(paymentMethod === "online" && settings.onlinePaymentEnabled && razorpayEnabled)) {
    throw new OrderError("That payment method is not available right now. Please choose another.");
  }

  const lines = [...qty].map(([id, n]) => {
    const p = products.data.find((x) => x.id === id);
    if (!p) throw new OrderError("Something in your bag is no longer sold. Please remove it and try again.");
    if (p.stock < n) throw new OrderError(p.stock > 0 ? `Only ${p.stock} left of ${p.name}. Please lower the quantity.` : `${p.name} is sold out. Please remove it from your bag.`);
    const image = p.images?.[0] || "";
    return { productId: id, name: p.name, price: Number(p.price), qty: n, image: image.startsWith("data:") ? "" : image };
  });
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);

  let discount = 0;
  if (coupon) {
    const c = couponRow.data;
    if (!c) throw new OrderError("That coupon is no longer valid. Please remove it from your bag.");
    if (subtotal < Number(c.min_order)) throw new OrderError(`Coupon ${c.code} needs an order of ₹${c.min_order} or more.`);
    discount = Math.min(subtotal, c.type === "percent" ? Math.round((subtotal * Number(c.value)) / 100) : Number(c.value));
  }
  const shippingFee = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const codFee = paymentMethod === "cod" ? settings.codExtraFee : 0;
  return {
    items: lines, shipping: address, payment_method: paymentMethod, payment_status: paymentMethod === "cod" ? "Pending (COD)" : AWAITING,
    subtotal, discount, shipping_fee: shippingFee, cod_fee: codFee, total: subtotal - discount + shippingFee + codFee,
    coupon: coupon ? couponRow.data.code : null, status: "Placed", user_id: null,
  };
}

/** Saves the order. Online orders also get a matching order at Razorpay. */
export async function saveOrder(row) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const id = "HES" + Math.floor(100000 + Math.random() * 900000);
    const { data: taken } = await supabaseAdmin.from("orders").select("id").eq("id", id).maybeSingle();
    if (taken) continue;
    const online = row.payment_method === "online";
    const rzp = online ? await razorpay("/orders", { amount: Math.round(row.total * 100), currency: "INR", receipt: id, notes: { order: id } }) : null;
    const { data, error } = await supabaseAdmin.from("orders").insert({ ...row, id, ...(rzp ? { razorpay_order_id: rzp.id } : {}) }).select().single();
    if (!error) return { order: orderFromRow(data), rzp };
    if (error.code === "23503" && row.user_id) { row = { ...row, user_id: null }; continue; } // unknown customer: keep the sale
    if (error.code !== "23505") throw new Error(error.message);
  }
  throw new Error("Could not find a free order number.");
}

/**
 * Marks an order paid, but only after asking Razorpay itself about the payment.
 * The browser and the webhook both end up here; running twice is harmless.
 * Returns null if the order isn't ours, and throws if the money isn't in yet.
 */
export async function confirmPayment(razorpayOrderId, paymentId) {
  if (!/^order_\w+$/.test(razorpayOrderId) || !/^pay_\w+$/.test(paymentId)) return null;
  const find = () => supabaseAdmin.from("orders").select("*").eq("razorpay_order_id", razorpayOrderId).maybeSingle();
  const { data: row, error } = await find();
  if (error) throw new Error(error.message);
  if (!row) return null;
  if (row.payment_status !== AWAITING) {
    if (row.razorpay_payment_id !== paymentId) console.error(`Order ${row.id} is already settled, but got another payment ${paymentId}. Check Razorpay for a refund.`);
    return orderFromRow(row);
  }

  const amount = Math.round(Number(row.total) * 100);
  let pay = await razorpay(`/payments/${paymentId}`);
  if (pay.order_id !== razorpayOrderId || pay.amount !== amount || pay.currency !== "INR") throw new Error(`Payment ${paymentId} does not match order ${row.id}.`);
  if (pay.status === "authorized") {
    // Uncaptured money goes back to the customer, so claim it now.
    pay = await razorpay(`/payments/${paymentId}/capture`, { amount, currency: "INR" }).catch(() => razorpay(`/payments/${paymentId}`));
  }
  if (pay.status !== "captured") throw new Error(`Payment ${paymentId} is ${pay.status}.`);

  const { data: paid, error: failed } = await supabaseAdmin.from("orders")
    .update({ payment_status: testMode ? "Paid (test)" : "Paid", razorpay_payment_id: paymentId })
    .eq("id", row.id).eq("payment_status", AWAITING).select().maybeSingle();
  if (failed) throw new Error(failed.message);
  return orderFromRow(paid || (await find()).data);
}
