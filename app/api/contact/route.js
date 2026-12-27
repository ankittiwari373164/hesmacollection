import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { adminEmails, emailEnabled, sendEmail } from "@/lib/email";
import { adminContactMessage } from "@/lib/emailTemplates";

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = clean(body.name, 100), email = clean(body.email, 254), message = clean(body.message, 5000);
  if (!name || !message || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    return NextResponse.json({ ok: false, message: "Please check your name, email address and message." }, { status: 400 });
  }
  // Nothing configured (local demo): accept, so the form can still be tried out.
  if (!supabaseAdminEnabled && !emailEnabled) return NextResponse.json({ ok: true, stored: false });

  let stored = false;
  if (supabaseAdminEnabled) {
    const { error } = await supabaseAdmin.from("messages").insert({ name, email, message });
    if (error) console.error("Contact message was not saved:", error.message);
    stored = !error;
  }
  const mail = await sendEmail({ to: adminEmails, ...adminContactMessage({ name, email, message }) });
  // Safe in the database or in the inbox: either way it reached the shop.
  if (stored || mail.ok) return NextResponse.json({ ok: true, stored });
  return NextResponse.json({ ok: false, message: "We could not send your message. Please try again, or email us directly." }, { status: 502 });
}
