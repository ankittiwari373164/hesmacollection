"use client";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShoppingBag, Heart, User, Menu, X, Search } from "lucide-react";
import { useStore, moneyFmt } from "@/lib/store";
import { CATEGORIES } from "@/lib/seed";

const shortName = (c) => c.name.split("/")[0].replace(/^The /, "").trim();

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const cart = useStore((s) => s.cart);
  const wishlist = useStore((s) => s.wishlist);
  const currentUser = useStore((s) => s.currentUser);
  const freeOver = useStore((s) => s.settings.freeShippingThreshold);
  const cartCount = useMemo(() => cart.reduce((a, c) => a + c.qty, 0), [cart]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open]);

  function onSearch(e) {
    e.preventDefault();
    if (query.trim()) router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
  }

  return (
    <>
      {/* the offer bar scrolls away; the rest stays */}
      <header className="sticky -top-9 z-50 bg-ivory border-b border-taupe">
        <div className="bg-rani text-paper h-9 flex items-center justify-center gap-8 text-[15px] px-4 whitespace-nowrap overflow-hidden">
          <Link href="/shop?category=bracelets" className="hover:underline underline-offset-4">Buy 4 bracelets, get a tennis bracelet free</Link>
          <span className="hidden md:inline">Free shipping over {moneyFmt(freeOver)}</span>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center h-16 sm:h-[76px]">
          <div className="flex items-center">
            <button className="lg:hidden -ml-2 p-2" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={24} /></button>
            <form onSubmit={onSearch} role="search" className="hidden lg:flex items-center gap-2 w-60 border-b border-ink/40 focus-within:border-plum py-1">
              <Search size={18} aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search jewellery"
                aria-label="Search jewellery"
                className="!bg-transparent !shadow-none w-full placeholder:text-ink/65"
              />
            </form>
          </div>

          <Link href="/" className="flex items-center gap-2.5 sm:gap-3" aria-label="Hesma Collection home">
            <img src="/logo-400.png" alt="" className="w-11 h-11 sm:w-14 sm:h-14 rounded-full" />
            <span className="font-display text-[1.1rem] sm:text-[1.7rem] leading-none whitespace-nowrap">Hesma Collection</span>
          </Link>

          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <Link href="/wishlist" className="relative p-2 hidden md:block" aria-label={`Wishlist, ${wishlist.length} saved`}>
              <Heart size={23} strokeWidth={1.7} /><Badge n={wishlist.length} />
            </Link>
            <Link href={currentUser ? "/account" : "/login"} className="p-2 hidden md:block" aria-label="Account"><User size={23} strokeWidth={1.7} /></Link>
            <Link href="/cart" className="relative p-2 hidden md:block" aria-label={`Bag, ${cartCount} items`}>
              <span data-bag className="block"><ShoppingBag size={23} strokeWidth={1.7} /></span><Badge n={cartCount} />
            </Link>
            <Link href="/shop" className="p-2 -mr-2 md:hidden" aria-label="Search the shop"><Search size={22} /></Link>
          </div>
        </div>

        <Suspense fallback={<div className="hidden lg:block h-11" />}><CategoryNav /></Suspense>
      </header>

      {open && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="fade absolute inset-0 bg-night/60" onClick={() => setOpen(false)} />
          <div className="drawer absolute left-0 top-0 h-full w-[86vw] max-w-sm bg-ivory p-6 overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <img src="/logo-400.png" alt="Hesma Collection" className="w-14 h-14 rounded-full" />
              <button autoFocus onClick={() => setOpen(false)} aria-label="Close menu" className="p-2 -mr-2"><X size={24} /></button>
            </div>
            <form onSubmit={onSearch} role="search" className="flex items-center gap-2 border-b border-ink/40 py-2 mb-6">
              <Search size={18} aria-hidden="true" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search jewellery" aria-label="Search jewellery" className="!bg-transparent !shadow-none w-full placeholder:text-ink/65" />
            </form>
            <nav className="flex flex-col">
              {CATEGORIES.map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} onClick={() => setOpen(false)} className="font-display text-2xl py-1.5">{shortName(c)}</Link>
              ))}
              <div className="rule my-5" />
              {[["Shop all", "/shop"], ["About", "/about"], ["Contact", "/contact"], ["Track order", "/track-order"]].map(([l, h]) => (
                <Link key={h} href={h} onClick={() => setOpen(false)} className="py-2">{l}</Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

function CategoryNav() {
  const current = useSearchParams().get("category");
  return (
    <nav aria-label="Categories" className="hidden lg:flex justify-center items-center gap-6 xl:gap-8 h-11 pb-1.5 px-6 text-base whitespace-nowrap">
      {CATEGORIES.map((c, i) => (
        <Link key={c.slug} href={`/shop?category=${c.slug}`} aria-current={current === c.slug ? "page" : undefined} className={`nav-link ${i > 6 ? "hidden xl:block" : ""}`}>{shortName(c)}</Link>
      ))}
      <Link href="/shop" className="nav-link">Shop all</Link>
    </nav>
  );
}

function Badge({ n }) {
  if (!n) return null;
  return <span key={n} className="pop absolute top-0 right-0 bg-rani text-paper text-xs font-medium min-w-5 h-5 px-1 rounded-full flex items-center justify-center">{n}</span>;
}
