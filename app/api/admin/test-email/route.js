import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminEmails, sendEmail } from "@/lib/email";
import { testMessage } from "@/lib/emailTemplates";

export async function POST() {
  if (!(await isAdminRequest())) return NextResponse.json({ ok: false, message: "Please log in again." }, { status: 401 });
  const result = await sendEmail({ to: adminEmails, ...testMessage() });
  return NextResponse.json({ ...result, to: adminEmails.join(", ") });
}
