import nodemailer from "nodemailer";

// Server only. Sends through the Hostinger mailbox set in the environment.
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const port = Number(process.env.SMTP_PORT || 465);

export const emailEnabled = Boolean(user && pass);
export const adminEmails = (process.env.ADMIN_EMAIL || user || "").split(",").map((s) => s.trim()).filter(Boolean);

let transport;

/** Returns { ok } and never throws, so a mail problem can't break an order. */
export async function sendEmail({ to, subject, html, text, replyTo }) {
  if (!emailEnabled) return { ok: false, message: "Email is not set up: SMTP_USER and SMTP_PASS are missing." };
  transport ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.hostinger.com",
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  try {
    await transport.sendMail({ from: { name: "Hesma Collection", address: user }, to, subject: subject.replace(/[\r\n]+/g, " "), html, text, replyTo });
    return { ok: true };
  } catch (e) {
    console.error("Email failed:", e.code || "", e.message);
    return { ok: false, message: e.code === "EAUTH" ? "The mailbox address or password is wrong." : e.message };
  }
}
