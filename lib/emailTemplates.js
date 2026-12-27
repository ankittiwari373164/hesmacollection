// Builds the subject, HTML and plain text of every email the shop sends.
import { isPaid, isTestPayment } from "./payment";

const SITE = (process.env.SITE_URL || "https://www.hesmacollection.in").replace(/\/$/, "");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cut = (s, n = 200) => String(s ?? "").slice(0, n);
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

function layout({ heading, intro, body = "", button }) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#FFEFF5;font-family:Arial,Helvetica,sans-serif;color:#2B0636">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">
<tr><td align="center" style="background:#4A0D6B;padding:24px"><img src="${SITE}/logo-400.png" width="72" height="72" alt="" style="border-radius:50%;display:block;margin:0 auto 10px"><span style="font-family:Georgia,serif;font-size:24px;color:#FFC548">Hesma Collection</span></td></tr>
<tr><td style="padding:28px 24px;font-size:16px;line-height:1.55">
<h1 style="font-family:Georgia,serif;font-size:25px;line-height:1.25;color:#4A0D6B;margin:0 0 12px">${esc(heading)}</h1>
<p style="margin:0 0 20px">${esc(intro)}</p>${body}
${button ? `<p style="margin:26px 0 0"><a href="${esc(button.href)}" style="background:#D4145A;color:#ffffff;text-decoration:none;padding:13px 26px;border-radius:999px;display:inline-block;font-weight:bold">${esc(button.label)}</a></p>` : ""}
</td></tr></table></td></tr></table></body></html>`;
}

const row = (a, b, bold) => `<tr><td style="padding:8px 0;border-top:1px solid #EFC9DA;${bold ? "font-weight:bold" : ""}">${esc(a)}</td><td align="right" style="padding:8px 0 8px 12px;border-top:1px solid #EFC9DA;white-space:nowrap;${bold ? "font-weight:bold" : ""}">${esc(b)}</td></tr>`;

function summary(o) {
  const lines = o.items.map((i) => [`${cut(i.name, 120)} × ${Number(i.qty)}`, money(i.price * i.qty)]);
  if (o.discount > 0) lines.push([`Discount${o.coupon ? ` (${cut(o.coupon, 30)})` : ""}`, "-" + money(o.discount)]);
  lines.push(["Shipping", o.shippingFee > 0 ? money(o.shippingFee) : "Free"]);
  if (o.codFee > 0) lines.push(["Cash on Delivery fee", money(o.codFee)]);
  const total = ["Total", money(o.total)];
  const s = o.shipping;
  const address = [s.name, s.address1, `${cut(s.city, 60)}, ${cut(s.state, 60)} ${cut(s.pincode, 10)}`, `Phone: ${cut(s.phone, 15)}`].map((x) => cut(x));
  return {
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:16px">${lines.map((l) => row(...l)).join("")}${row(...total, true)}</table>
<p style="margin:22px 0 4px;font-weight:bold">Delivery address</p><p style="margin:0">${address.map(esc).join("<br>")}</p>`,
    text: [...lines, total].map(([a, b]) => `${a}: ${b}`).join("\n") + `\n\nDelivery address\n${address.join("\n")}`,
  };
}

const track = { label: "Track your order", href: `${SITE}/track-order` };
const trackText = `\n\nTrack your order: ${SITE}/track-order`;

export function customerConfirmation(o) {
  const heading = "Thank you, we have your order";
  const intro = `Your order #${o.id} has been placed. ${o.paymentMethod === "cod" ? `Please keep ${money(o.total)} ready to pay on delivery.` : isPaid(o) ? `We have received your payment of ${money(o.total)}.` : "Payment method: online."} We will email you when it ships.`;
  const s = summary(o);
  return { subject: `Order #${o.id} placed`, html: layout({ heading, intro, body: s.html, button: track }), text: `${heading}\n\n${intro}\n\n${s.text}${trackText}` };
}

export function adminNewOrder(o) {
  const cod = o.paymentMethod === "cod";
  const heading = `New order #${o.id}: ${money(o.total)}`;
  const intro = cod
    ? `Cash on Delivery. Collect ${money(o.total)} from the customer.`
    : isTestPayment(o)
      ? "TEST payment. Razorpay is in test mode, so no money was received. Do not ship this order."
      : isPaid(o)
        ? `Paid online through Razorpay. Payment ID: ${cut(o.paymentId, 40)}.`
        : "Online payment that is not confirmed. Do not ship until you see the money in Razorpay.";
  const s = summary(o);
  const email = cut(o.shipping.email, 254);
  return {
    subject: `New order #${o.id}, ${money(o.total)}, ${cod ? "COD" : isTestPayment(o) ? "TEST payment" : isPaid(o) ? "PAID" : "not paid"}`,
    html: layout({ heading, intro, body: s.html + `<p style="margin:6px 0 0">Email: ${esc(email)}</p>`, button: { label: "Open orders", href: `${SITE}/admin/orders` } }),
    text: `${heading}\n\n${intro}\n\n${s.text}\nEmail: ${email}\n\n${SITE}/admin/orders`,
    replyTo: email,
  };
}

const STATUS = {
  Confirmed: ["Your order is confirmed", "We have confirmed your order and are getting it ready."],
  Shipped: ["Your order has shipped", "Your order is packed and on its way to you."],
  "Out for Delivery": ["Your order is out for delivery", "Your order should reach you soon. Please keep your phone close."],
  Delivered: ["Your order has been delivered", "We hope you love it. If anything is not right, just reply to this email."],
  Cancelled: ["Your order has been cancelled", "Your order was cancelled. If you did not expect this, or if you already paid, reply to this email and we will help."],
};

/** Null for a status that customers don't get an email about. */
export function customerStatus(o) {
  if (!STATUS[o.status]) return null;
  const [heading, line] = STATUS[o.status];
  const due = o.paymentMethod === "cod" && ["Shipped", "Out for Delivery"].includes(o.status) ? ` Please keep ${money(o.total)} ready to pay on delivery.` : "";
  const intro = `Order #${o.id}. ${line}${due}`;
  const s = summary(o);
  return { subject: `Order #${o.id}: ${o.status.toLowerCase()}`, html: layout({ heading, intro, body: s.html, button: track }), text: `${heading}\n\n${intro}\n\n${s.text}${trackText}` };
}

export function adminContactMessage({ name, email, message }) {
  const heading = `Message from ${name}`;
  return {
    subject: `Website message from ${name}`,
    html: layout({ heading, intro: `${email} wrote through the Contact page. Reply to this email to answer them.`, body: `<p style="margin:0;white-space:pre-wrap;border-top:1px solid #EFC9DA;padding-top:16px">${esc(message)}</p>` }),
    text: `${heading} (${email})\n\n${message}`,
    replyTo: email,
  };
}

export function passwordReset(token) {
  // After the #, so the token never reaches server logs.
  const href = `${SITE}/reset-password#token=${encodeURIComponent(token)}`;
  const heading = "Set a new password";
  const intro = "Someone asked to reset the password for your Hesma Collection account. If it was you, use the button below. The link works once and expires soon.";
  const note = "If it wasn't you, ignore this email. Your password stays the same.";
  return { subject: "Reset your password", html: layout({ heading, intro, body: `<p style="margin:0">${esc(note)}</p>`, button: { label: "Set a new password", href } }), text: `${heading}\n\n${intro}\n\n${href}\n\n${note}` };
}

export function testMessage() {
  const intro = "Your website can send email. Order and contact form emails will arrive at this address.";
  return { subject: "Test email from your website", html: layout({ heading: "Email is working", intro }), text: intro };
}
