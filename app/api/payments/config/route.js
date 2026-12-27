import { NextResponse } from "next/server";
import { supabaseAdminEnabled } from "@/lib/supabaseAdmin";
import { razorpayEnabled, webhookEnabled, testMode } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

/** Says whether online payment is ready. Contains no keys. */
export async function GET() {
  return NextResponse.json({ enabled: razorpayEnabled && supabaseAdminEnabled, test: testMode, webhook: webhookEnabled });
}
