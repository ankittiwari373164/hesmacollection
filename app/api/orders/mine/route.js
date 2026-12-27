import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { customerId } from "@/lib/customerAuth";
import { orderFromRow } from "@/lib/mappers";
import { AWAITING } from "@/lib/payment";

/** The signed-in customer's own orders. */
export async function GET(req) {
  if (!supabaseAdminEnabled) return NextResponse.json({ ok: false }, { status: 501 });
  const id = await customerId(req);
  if (!id) return NextResponse.json({ ok: false, message: "Please sign in again." }, { status: 401 });
  const { data, error } = await supabaseAdmin.from("orders").select("*").eq("user_id", id).neq("payment_status", AWAITING).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ ok: false, message: "Your orders could not be loaded." }, { status: 502 });
  return NextResponse.json({ ok: true, orders: data.map(orderFromRow) }, { headers: { "Cache-Control": "no-store" } });
}
