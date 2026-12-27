import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseAdminEnabled } from "@/lib/supabaseAdmin";

const fail = (message, status) => NextResponse.json({ ok: false, message }, { status });

/** Creates a real customer account. The browser signs in to it afterwards. */
export async function POST(req) {
  if (!supabaseAdminEnabled) return fail("Accounts are not set up yet.", 501);
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 100);
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Please enter your name and a valid email address.", 400);
  if (password.length < 8) return fail("Please use a password of at least 8 characters.", 400);

  const { error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
  if (!error) return NextResponse.json({ ok: true });
  if (error.code === "email_exists") return fail("An account with this email already exists. Sign in, or use Forgot password.", 409);
  if (error.code === "weak_password") return fail("That password is too easy to guess. Please choose another.", 400);
  console.error("Register:", error.code, error.message);
  return fail("We could not create your account. Please try again.", 502);
}
