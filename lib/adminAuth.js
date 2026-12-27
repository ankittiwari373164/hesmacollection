import { cookies } from "next/headers";
import crypto from "crypto";

export const ADMIN_COOKIE = "hesma_admin";
export const SESSION_SECONDS = 60 * 60 * 12;

// This password was once printed on the login page, so a live site never accepts it.
const OLD_DEFAULT = "hesma@admin";
const live = process.env.NODE_ENV === "production";
const set = process.env.ADMIN_PASSWORD || "";
const password = live ? (set === OLD_DEFAULT ? "" : set) : set || OLD_DEFAULT;

export const adminPasswordReady = Boolean(password);

const same = (a, b) => {
  const hash = (s) => crypto.createHash("sha256").update(String(s)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
};
const sign = (expires) => crypto.createHmac("sha256", password + (process.env.SUPABASE_SERVICE_ROLE_KEY || "")).update(`admin-session:${expires}`).digest("hex");

export const passwordMatches = (typed) => adminPasswordReady && typeof typed === "string" && same(typed, password);

/** The session carries its own end time, so an old copied cookie stops working. */
export function signToken() {
  const expires = Date.now() + SESSION_SECONDS * 1000;
  return `${expires}.${sign(expires)}`;
}

export async function isAdminRequest() {
  if (!adminPasswordReady) return false;
  const [expires, signature] = ((await cookies()).get(ADMIN_COOKIE)?.value || "").split(".");
  return Boolean(signature) && Number(expires) > Date.now() && same(signature, sign(expires));
}
