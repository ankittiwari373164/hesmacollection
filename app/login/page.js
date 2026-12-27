"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only pages of this site, never an outside address.
  const asked = searchParams.get("redirect") || "";
  const redirect = /^\/(?![/\\])/.test(asked) ? asked : "/account";
  const login = useStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await login(email, password);
    setBusy(false);
    if (!res.ok) { setError(res.message); return; }
    router.push(redirect);
  }

  return (
    <div className="max-w-md mx-auto px-6 py-20">
      <h1 className="page-title mb-2 text-center">Welcome Back</h1>
      <p className="text-center text-ink/80 mb-10 text-base">
        {redirect === "/checkout" ? "Sign in to continue to checkout" : "Sign in to your Hesma account"}
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
        <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
        <p className="text-right"><Link href="/forgot-password" className="text-oxblood">Forgot password?</Link></p>
        {error && <div role="alert" className="text-base text-oxblood">{error}</div>}
        <button disabled={busy} className="btn-primary w-full py-3">{busy ? "Signing in…" : "Sign In"}</button>
      </form>
      <p className="text-center text-base text-ink/80 mt-6">
        New here? <Link href={`/register?redirect=${encodeURIComponent(redirect)}`} className="text-oxblood">Create an account</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-6 py-24 text-center text-ink/80 text-base">Loading…</div>}>
      <LoginInner />
    </Suspense>
  );
}

export function Field({ label, type = "text", value, onChange, autoComplete }) {
  return (
    <label className="block text-[15px] text-ink/80">
      {label}
      <input type={type} autoComplete={autoComplete} value={value} required onChange={(e) => onChange(e.target.value)} className="mt-1 w-full border border-taupe rounded-sm px-4 py-3 bg-white" />
    </label>
  );
}
