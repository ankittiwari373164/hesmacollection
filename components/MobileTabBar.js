"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Grid2x2, Heart, ShoppingBag, User } from "lucide-react";
import { useStore } from "@/lib/store";

const TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Shop", icon: Grid2x2 },
  { href: "/wishlist", label: "Saved", icon: Heart },
  { href: "/cart", label: "Bag", icon: ShoppingBag },
  { href: "/account", label: "Account", icon: User },
];

export default function MobileTabBar() {
  const pathname = usePathname();
  const cart = useStore((s) => s.cart);
  const wishlist = useStore((s) => s.wishlist);
  const cartCount = cart.reduce((a, c) => a + c.qty, 0);

  if (pathname.startsWith("/admin")) return null;
  const activeIndex = TABS.findIndex(({ href }) => (href === "/" ? pathname === "/" : pathname.startsWith(href)));

  return (
    <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-ivory border-t border-taupe pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 relative">
        {/* one gold bead slides along the bar to the page you're on */}
        {activeIndex >= 0 && (
          <span aria-hidden="true" className="absolute top-0 left-0 w-1/5 flex justify-center transition-transform duration-500 ease-[cubic-bezier(.3,1.3,.5,1)]" style={{ transform: `translateX(${activeIndex * 100}%)` }}>
            <span className="bead w-3 h-3 -mt-1.5" />
          </span>
        )}
        {TABS.map(({ href, label, icon: Icon }, i) => {
          const active = i === activeIndex;
          const count = href === "/cart" ? cartCount : href === "/wishlist" ? wishlist.length : 0;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-0.5 pt-3 pb-2 ${active ? "text-rani font-semibold" : "text-ink/75"}`}>
              <span className="relative">
                <span className="block" {...(href === "/cart" ? { "data-bag": true } : {})}><Icon size={22} strokeWidth={active ? 2.2 : 1.7} /></span>
                {count > 0 && (
                  <span key={count} className="pop absolute -top-1.5 -right-2.5 bg-rani text-paper text-[11px] font-medium min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">{count}</span>
                )}
              </span>
              <span className="text-xs">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
