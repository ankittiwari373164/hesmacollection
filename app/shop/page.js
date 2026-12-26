"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES, findCategory, inCategory } from "@/lib/seed";
import ProductCard from "@/components/ProductCard";
import { useStore, moneyFmt } from "@/lib/store";

function ShopInner() {
  const params = useSearchParams();
  const urlQ = params.get("q") || "";
  // A new search from the header starts fresh; everything else keeps its place.
  return <Shop key={urlQ} initialQ={urlQ} category={params.get("category") || "all"} />;
}

function Shop({ initialQ, category }) {
  const router = useRouter();
  const stripRef = useRef(null);
  // On phones, slide the category strip along to the one that is open.
  useEffect(() => {
    const strip = stripRef.current;
    const chip = strip?.querySelector('[aria-pressed="true"]');
    if (chip) strip.scrollLeft += chip.getBoundingClientRect().left - strip.getBoundingClientRect().left - 24;
  }, [category]);
  const products = useStore((s) => s.products);
  const [q, setQ] = useState(initialQ);
  const [sort, setSort] = useState("featured");
  const [limit, setLimit] = useState(null); // null = no price limit chosen

  const ceiling = useMemo(() => Math.max(1000, Math.ceil(Math.max(0, ...products.map((p) => p.price)) / 100) * 100), [products]);
  const maxPrice = limit ?? ceiling;

  // The category lives in the address, so menu links, Back and sharing all work.
  function setCategory(slug) {
    const next = new URLSearchParams();
    if (initialQ) next.set("q", initialQ);
    if (slug !== "all") next.set("category", slug);
    router.push(`/shop${next.size ? `?${next}` : ""}`, { scroll: false });
  }

  const filtered = useMemo(() => {
    let list = products.filter((p) => (category === "all" ? true : inCategory(p, category)));
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
    list = list.filter((p) => p.price <= maxPrice);
    if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, category, q, sort, maxPrice]);

  const all = [{ slug: "all", name: "All jewellery" }, ...CATEGORIES];
  const title = findCategory(category)?.name || "All jewellery";
  const reset = () => { setQ(""); setLimit(null); router.push("/shop", { scroll: false }); };

  return (
    <div>
      <div className="on-dark bg-plum">
        <div className="max-w-7xl mx-auto px-6 py-10 sm:py-16"><h1 className="page-title">{title}</h1></div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 sm:py-12 flex flex-col lg:flex-row gap-8 lg:gap-14">
        <aside className="lg:w-60 shrink-0 min-w-0 space-y-7">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" className="w-full border border-taupe rounded-full px-5 py-2.5" />
          <div>
            <h2 className="font-display text-xl mb-3 hidden lg:block">Category</h2>
            {/* a swipeable strip on phones, a list on larger screens */}
            <ul ref={stripRef} className="flex lg:flex-col gap-2 lg:gap-0.5 overflow-x-auto scrollbar-hide -mx-6 px-6 lg:mx-0 lg:px-0">
              {all.flatMap((c) => [c, ...(c.children || []).map((k) => ({ ...k, child: true }))]).map((c) => {
                const on = category === c.slug;
                return (
                  <li key={c.slug} className={`shrink-0 ${c.child ? "lg:pl-5" : ""}`}>
                    <button onClick={() => setCategory(c.slug)} aria-pressed={on}
                      className={`flex items-center text-left whitespace-nowrap lg:whitespace-normal rounded-full border px-4 py-2 lg:border-0 lg:px-0 lg:py-1.5 transition-colors ${on ? "bg-rani text-paper border-rani lg:bg-transparent lg:text-rani lg:font-semibold" : "border-taupe text-ink/85 hover:text-rani"}`}>
                      <span aria-hidden="true" className={`bead hidden lg:block h-2.5 shrink-0 transition-all duration-300 ${on ? "w-2.5 mr-2.5" : "w-0 mr-0"}`} />
                      {c.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <label className="block">
            <span className="block mb-2">Up to <b className="font-semibold">{moneyFmt(maxPrice)}</b></span>
            <input type="range" min={100} max={ceiling} step={100} value={maxPrice} onChange={(e) => setLimit(Number(e.target.value))} className="w-full accent-rani" />
          </label>
        </aside>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center mb-6">
            <span role="status" className="text-ink/75">{filtered.length} {filtered.length === 1 ? "product" : "products"}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products" className="border border-taupe rounded-full px-4 py-2">
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
            </select>
          </div>
          {products.length === 0 ? (
            <div className="text-center py-24 text-ink/75">Loading the latest collection…</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24">
              <p className="font-display text-2xl mb-5">Nothing matches those filters</p>
              <button onClick={reset} className="btn-outline px-6 py-2.5">Show all jewellery</button>
            </div>
          ) : (
            <div key={`${category}-${sort}`} className="fade grid grid-cols-2 md:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-9">
              {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-6 py-24 text-center text-ink/75">Loading…</div>}>
      <ShopInner />
    </Suspense>
  );
}
