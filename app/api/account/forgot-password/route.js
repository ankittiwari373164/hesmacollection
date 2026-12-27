import { createHash } from "node:crypto";
import { NextResponse, after } from "next/server";
import { supabaseAdmin, supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { emailEnabled, sendEmail } from "@/lib/email";
import { passwordReset } from "@/lib/emailTemplates";

const WAIT = 2 * 60 * 1000; // at most one email per address in this time

/** True if this address may be sent a link now. Safe if two requests race. */
async function takeTurn(email) {
  const email_hash = createHash("sha256").update(email).digest("hex");
  const now = new Date();
  const again = await supabaseAdmin.from("password_reset_requests").update({ sent_at: now.toISOString() })
    .eq("email_hash", email_hash).lt("sent_at", new Date(now - WAIT).toISOString()).select();
  if (again.error) throw new Error(again.error.message);
  if (again.data.length) return true;
  const { error } = await supabaseAdmin.from("password_reset_requests").insert({ email_hash });
  if (error && error.code !== "23505") throw new Error(error.message);
  return !error;
}

export async function POST(req) {
  if (!supabaseAdminEnabled || !emailEnabled) return NextResponse.json({ ok: false, message: "Password reset is not set up yet. Please contact us." }, { status: 501 });
  const { email: raw } = await req.json().catch(() => ({}));
  const email = String(raw || "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return NextResponse.json({ ok: false, message: "Enter a valid email address." }, { status: 400 });

  try {
    if (await takeTurn(email)) {
      // Done after the reply, so its timing doesn't reveal who has an account.
      after(async () => {
        const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email });
        if (error) { if (error.code !== "user_not_found") console.error("Reset link:", error.message); return; }
        await sendEmail({ to: email, ...passwordReset(data.properties.hashed_token) });
      });
    }
  } catch (e) {
    console.error("Forgot password: has db/add-password-reset.sql been run?", e.message);
    return NextResponse.json({ ok: false, message: "We could not send the email. Please try again later." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
