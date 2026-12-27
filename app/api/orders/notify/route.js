import { NextResponse } from "next/server";
import { supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { emailEnabled } from "@/lib/email";
import { sendOrderEmails } from "@/lib/orderEmails";

/** Called by the browser once an order is placed (and paid, if online). */
export async function POST(req) {
  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== "string" || !/^HES\d{6}$/.test(id)) return NextResponse.json({ ok: false }, { status: 400 });
  if (!supabaseAdminEnabled || !emailEnabled) return NextResponse.json({ ok: false, message: "Email is not set up." }, { status: 501 });
  return NextResponse.json(await sendOrderEmails(id));
}
