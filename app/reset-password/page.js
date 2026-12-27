"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Field } from "../login/page";

const readToken = () => new URLSearchParams(window.location.hash.slice(1)).get("token") || "";
const onHash = (fn) => { window.addEventListener("hashchange", fn); return () => window.removeEventListener("hashchange", fn); };

export default function ResetPasswordPage() {
  const router = useRouter();
  const resetPassword = useStore((s) => s.resetPassword);
  const token = useSyncExternalStore(onHash, readToken, () => null); // null until the browser takes over
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (password.length < 8) return setError("Please use a password of at least 8 characters.");
    if (password !== again) return setError("The two passwords don't match.");
    setBusy(true);
    setError("");
    const r = await resetPassword(token, password);
    if (r.ok) return router.replace("/account");
    setBusy(false);
    if (r.expired) setExpired(true);
    else setError(r.message);
  }

  if (token === null) return <div className="max-w-md mx-auto px-6 py-24 text-center text-ink/80">Loading…</div>;
  if (!token || expired) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center">
        <h1 className="page-title mb-4">This link no longer works</h1>
        <p className="text-ink/80 mb-8">Reset links work once and expire after a while. Only the newest one is valid.</p>
        <Link href="/forgot-password" className="btn-primary inline-block px-8 py-3">Get a new link</Link>
      </div>
    );
  }
  return (
    <div className="max-w-md mx-auto px-6 py-20">
      <h1 className="page-title mb-10 text-center">Set a new password</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="New password (at least 8 characters)" type="password" autoComplete="new-password" value={password} onChange={setPassword} />
        <Field label="Type it again" type="password" autoComplete="new-password" value={again} onChange={setAgain} />
        {error && <p role="alert" className="text-oxblood">{error}</p>}
        <button disabled={busy} className="btn-primary w-full py-3">{busy ? "Saving…" : "Save new password"}</button>
      </form>
    </div>
  );
}
