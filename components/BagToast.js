"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

/** Confirms what was just added, wherever on the site it was added from. */
export default function BagToast() {
  const [note, setNote] = useState(null);
  const pathname = usePathname();

  useEffect(() => {
    let timer;
    const stop = useStore.subscribe((s, prev) => {
      if (s.cart === prev.cart) return;
      const grown = s.cart.find((c) => c.qty > (prev.cart.find((o) => o.productId === c.productId)?.qty || 0));
      const product = grown && s.products.find((p) => p.id === grown.productId);
      if (!product) return;
      setNote({ name: product.name, key: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), 3600);
    });
    return () => { stop(); clearTimeout(timer); };
  }, []);

  const hidden = !note || /^\/(cart|checkout|login|admin)/.test(pathname);
  return (
    <div aria-live="polite" className="fixed z-[70] inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] md:inset-x-auto md:right-6 md:bottom-6 pointer-events-none">
      {!hidden && (
        <div key={note.key} className="toast pointer-events-auto bg-plum text-paper rounded-full pl-6 pr-2 py-2 flex items-center gap-4 max-w-md mx-auto">
          <span className="flex-1 min-w-0 truncate"><span className="font-medium">{note.name}</span> is in your bag</span>
          <Link href="/cart" className="shrink-0 rounded-full bg-paper text-plum font-medium px-4 py-1.5">View bag</Link>
        </div>
      )}
    </div>
  );
}
