import { NextResponse } from "next/server";
import { ADMIN_COOKIE, SESSION_SECONDS, adminPasswordReady, passwordMatches, signToken } from "@/lib/adminAuth";

export async function POST(req) {
  if (!adminPasswordReady) {
    return NextResponse.json({ ok: false, message: "Admin login is off until a new ADMIN_PASSWORD is set in the hosting settings." }, { status: 503 });
  }
  const { password } = await req.json().catch(() => ({}));
  if (!passwordMatches(password)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down guessing
    return NextResponse.json({ ok: false, message: "Incorrect password." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, signToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return res;
}
