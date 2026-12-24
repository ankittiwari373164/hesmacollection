"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { clearSiteCache } from "@/lib/clearCache";
import { RefreshCcw, CheckCircle2 } from "lucide-react";

export default function ClearCachePage() {
  const router = useRouter();
  const [done, setDone] = useState(false);

  function handleClear() {
    clearSiteCache();
    setDone(true);
    setTimeout(() => {
      window.location.href = "/";
    }, 1200);
  }

  return (
    <div className="max-w-md mx-auto px-6 py-24 text-center">
      {done ? (
        <>
          <CheckCircle2 className="mx-auto text-oxblood mb-5" size={40} />
          <h1 className="page-title mb-2">Cache cleared</h1>
          <p className="text-ink/80 text-base">Taking you back to the homepage with a clean slate…</p>
        </>
      ) : (
        <>
          <RefreshCcw className="mx-auto text-bronze mb-5" size={36} />
          <h1 className="page-title mb-3">Clear site data</h1>
          <p className="text-ink/80 text-base mb-8 leading-relaxed">
            If you&apos;re seeing outdated products, an incorrect cart, or anything else that looks wrong,
            this will reset your saved cart, wishlist, and login on this device, then reload the site fresh.
            It won&apos;t affect your account or orders — those live on the server.
          </p>
          <button onClick={handleClear} className="btn-primary px-8 py-3">
            Clear cache & reload
          </button>
        </>
      )}
    </div>
  );
}