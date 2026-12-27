import { createHmac, timingSafeEqual } from "node:crypto";

// Server only. Talks to Razorpay with the secret key.
const API = "https://api.razorpay.com/v1";
export const keyId = process.env.RAZORPAY_KEY_ID || "";
const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";

export const razorpayEnabled = Boolean(keyId && keySecret);
export const webhookEnabled = Boolean(webhookSecret);
export const testMode = keyId.startsWith("rzp_test_");

export async function razorpay(path, body) {
  const res = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"), "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Razorpay ${res.status}: ${json.error?.description || "request failed"}`);
  return json;
}

function signedBy(secret, payload, signature) {
  if (!secret || typeof signature !== "string") return false;
  const want = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const checkoutSignatureOk = (orderId, paymentId, signature) => signedBy(keySecret, `${orderId}|${paymentId}`, signature);
export const webhookSignatureOk = (rawBody, signature) => signedBy(webhookSecret, rawBody, signature);
