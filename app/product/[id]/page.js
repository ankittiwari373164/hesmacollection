"use client";
import { use, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, moneyFmt } from "@/lib/store";
import ProductCard from "@/components/ProductCard";
import { Heart, Star, Truck, ShieldCheck, RotateCcw } from "lucide-react";
import Link from "next/link";
import ProductGallery from "@/components/ProductGallery";
import ResponsiveRow from "@/components/ResponsiveRow";
import { CATEGORIES } from "@/lib/seed";
import { flyToBag } from "@/lib/motion";

export default function ProductPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const products = useStore((s) => s.products);
  const product = products.find((p) => p.id === id);
  const addToCart = useStore((s) => s.addToCart);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const wishlist = useStore((s) => s.wishlist);
  const currentUser = useStore((s) => s.currentUser);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const galleryRef = useRef(null);
  const freeOver = useStore((s) => s.settings.freeShippingThreshold);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-28 text-center">
        {products.length === 0 ? <p className="text-ink/75">Loading this piece…</p> : (
          <>
            <h1 className="page-title mb-6">We can&rsquo;t find that piece</h1>
            <Link href="/shop" className="btn-primary inline-block px-8 py-3">Shop all jewellery</Link>
          </>
        )}
      </div>
    );
  }

  const discount = Math.round(((product.mrp - product.price) / product.mrp) * 100);
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const isWished = wishlist.includes(product.id);

  function handleAdd() {
    addToCart(product.id, qty);
    flyToBag(galleryRef.current?.querySelector("[data-main]"));
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  function handleBuyNow() {
    addToCart(product.id, qty);
    router.push(currentUser ? "/checkout" : "/login?redirect=/checkout");
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 sm:py-10">
      <div className="text-[15px] text-ink/75 mb-6 sm:mb-8">
        <Link href="/shop">Shop</Link> / <Link href={`/shop?category=${product.category}`} className="hover:underline">{CATEGORIES.find((c) => c.slug === product.category)?.name || product.category}</Link> / <span className="text-ink">{product.name}</span>
      </div>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-16 items-start">
        <div ref={galleryRef} className="min-w-0"><ProductGallery images={product.images} alt={product.name} /></div>

        <div className="md:sticky md:top-32">
          <h1 className="page-title mb-3">{product.name}</h1>
          {product.reviews > 0 && (
            <div className="flex items-center gap-1.5 text-bronze-dark mb-5">
              <Star size={17} fill="currentColor" aria-hidden="true" /> {product.rating} <span className="text-ink/75">from {product.reviews} reviews</span>
            </div>
          )}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-semibold text-rani">{moneyFmt(product.price)}</span>
            {product.mrp > product.price && (
              <>
                <span className="text-lg text-ink/65 line-through">{moneyFmt(product.mrp)}</span>
                <span className="text-rani font-medium">{discount}% off</span>
              </>
            )}
          </div>
          <p className="text-[15px] text-ink/70 mb-6">Inclusive of all taxes</p>

          <p className="text-ink/85 leading-relaxed mb-6 max-w-[58ch]">{product.description}</p>

          <div className="flex gap-6 text-[15px] text-ink/75 mb-6"><span>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span>{product.sku && <span>SKU {product.sku}</span>}</div>

          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center border border-taupe rounded-full overflow-hidden">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-12 h-12 text-xl hover:bg-parchment" aria-label="Decrease quantity">−</button>
              <span className="w-8 text-center font-medium">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(product.stock, q + 1))} className="w-12 h-12 text-xl hover:bg-parchment" aria-label="Increase quantity">+</button>
            </div>
            <button
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={isWished}
              className="flex items-center gap-2 h-12 px-3 hover:text-plum"
            >
              <Heart key={isWished} size={21} fill={isWished ? "currentColor" : "none"} className={isWished ? "pop text-rani" : ""} />
              {isWished ? "Saved" : "Save to wishlist"}
            </button>
          </div>

          <div className="flex gap-4 mb-8">
            <button
              onClick={handleAdd}
              className="btn-outline flex-1 py-3.5"
              disabled={product.stock === 0}
            >
              {added ? "Added to bag" : "Add to bag"}
            </button>
            <button onClick={handleBuyNow} className="btn-primary flex-1 py-3.5" disabled={product.stock === 0}>
              Buy now
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-taupe pt-6 text-[15px] leading-snug text-ink/85">
            <div className="flex flex-col gap-2"><Truck size={22} strokeWidth={1.6} className="text-bronze" /> Free shipping over {moneyFmt(freeOver)}</div>
            <div className="flex flex-col gap-2"><ShieldCheck size={22} strokeWidth={1.6} className="text-bronze" /> Anti-tarnish guarantee</div>
            <div className="flex flex-col gap-2"><RotateCcw size={22} strokeWidth={1.6} className="text-bronze" /> 7-day easy returns</div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-24">
          <h2 className="section-title mb-8">You may also like</h2>
          <ResponsiveRow
            items={related}
            keyFn={(p) => p.id}
            renderItem={(p) => <ProductCard product={p} />}
          />
        </div>
      )}
    </div>
  );
}