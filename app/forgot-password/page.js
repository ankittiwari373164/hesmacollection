"use client";
import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { Field } from "../login/page";

export default function ForgotPasswordPage() {
  const requestReset = useStore((s) => s.requestReset);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await requestReset(email);
    setBusy(false);
    if (r.ok) setSentTo(email);
    else setError(r.message);
  }

  return (
    <div className="max-w-md mx-auto px-6 py-20">
      <h1 className="page-title mb-4 text-center">{sentTo ? "Check your email" : "Forgot password"}</h1>
      {sentTo ? (
        <div role="status" className="text-center text-ink/80 space-y-4">
          <p>If there is an account for <b className="break-words">{sentTo}</b>, a link to set a new password is on its way.</p>
          <p>Nothing after a few minutes? Look in spam, or check that this is the email you signed up with. You can ask for another link after two minutes.</p>
          <button onClick={() => setSentTo("")} className="link">Try another email</button>
        </div>
      ) : (
        <>
          <p className="text-center text-ink/80 mb-10">Enter your account email and we&apos;ll send you a link to set a new password.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
            {error && <p role="alert" className="text-oxblood">{error}</p>}
            <button disabled={busy} className="btn-primary w-full py-3">{busy ? "Sending…" : "Send reset link"}</button>
          </form>
        </>
      )}
      <p className="text-center text-ink/80 mt-6"><Link href="/login" className="text-oxblood">Back to sign in</Link></p>
    </div>
  );
}
