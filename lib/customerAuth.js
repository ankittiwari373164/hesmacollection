import { supabaseAdmin } from "./supabaseAdmin";

/** Server only. The id of the signed-in customer, checked with Supabase, or null. */
export async function customerId(req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  return error ? null : data.user.id;
}
