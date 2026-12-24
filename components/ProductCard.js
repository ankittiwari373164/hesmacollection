"use client";
import { useRef } from "react";
import Link from "next/link";
import { Heart, Plus, Star } from "lucide-react";
import { useStore, moneyFmt } from "@/lib/store";
import { onImgError, IMG_FALLBACK } from "@/lib/imgFallback";
import { flyToBag } from "@/lib/motion";

export default function ProductCard({ product }) {
  const imgRef = useRef(null);
  const wishlist = useStore((s) => s.wishlist);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);
  const isWished = wishlist.includes(product.id);
  const soldOut = product.stock === 0;
  const discount = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
  const second = product.images[1];
  const badge = soldOut ? "Sold out" : product.buy1get2 ? "Buy 1 Get 2" : discount > 0 ? `${discount}% off` : null;

  function add() {
    addToCart(product.id, 1);
    flyToBag(imgRef.current);
  }

  return (
    <div className="group">
      <div className="relative overflow-hidden bg-parchment aspect-[4/5]">
        <Link href={`/product/${product.id}`} aria-label={product.name} className="block w-full h-full">
          <img ref={imgRef} src={product.images[0] || IMG_FALLBACK} alt={product.name} loading="lazy" onError={onImgError}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
          {second && (
            <img src={second} alt="" loading="lazy" onError={onImgError}
              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          )}
        </Link>
        {badge && <span className="absolute top-0 left-0 bg-rani text-paper text-sm leading-none px-2.5 py-2 pointer-events-none">{badge}</span>}
        <button onClick={() => toggleWishlist(product.id)} aria-pressed={isWished} aria-label={`Save ${product.name} to wishlist`}
          className="absolute top-1.5 right-1.5 w-10 h-10 rounded-full bg-paper text-rani grid place-items-center">
          <Heart key={isWished} size={19} strokeWidth={1.8} fill={isWished ? "currentColor" : "none"} className={isWished ? "pop" : ""} />
        </button>
        {!soldOut && (
          <>
            <button onClick={add} className="card-add absolute inset-x-0 bottom-0 bg-plum text-paper font-medium py-3 hover:bg-rani">Add to bag</button>
            <button onClick={add} aria-label={`Add ${product.name} to bag`} className="card-add-touch absolute bottom-2 right-2 w-11 h-11 rounded-full bg-plum text-paper grid place-items-center active:scale-90 transition-transform">
              <Plus size={22} />
            </button>
          </>
        )}
      </div>
      <Link href={`/product/${product.id}`} className="block mt-3.5 leading-snug">
        <div className="line-clamp-2">{product.name}</div>
        <div className="flex flex-wrap items-baseline gap-x-2 mt-1">
          <span className="font-semibold text-oxblood">{moneyFmt(product.price)}</span>
          {product.mrp > product.price && <s className="text-[15px] text-ink/65">{moneyFmt(product.mrp)}</s>}
        </div>
        {product.reviews > 0 && (
          <div className="flex items-center gap-1 text-[15px] text-bronze-dark mt-1">
            <Star size={14} fill="currentColor" aria-hidden="true" /> {product.rating} <span className="text-ink/65">({product.reviews})</span>
          </div>
        )}
      </Link>
    </div>
  );
}
