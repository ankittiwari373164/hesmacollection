"use client";
import Link from "next/link";
import { CATEGORIES, inCategory, BUNDLES, HERO_SLIDE } from "@/lib/seed";
import ProductCard from "@/components/ProductCard";
import ResponsiveRow, { THREE_UP } from "@/components/ResponsiveRow";
import HeroPendant from "@/components/HeroPendant";
import Hang from "@/components/Hang";
import { SectionHeader } from "@/components/Section";
import { useStore } from "@/lib/store";
import { onImgError } from "@/lib/imgFallback";
import { Star } from "lucide-react";

const HERO_PHOTO = "https://images.unsplash.com/photo-1620656798579-1984d9e87df7?q=80&w=1000&h=1000&auto=format&fit=crop";

const REVIEWS = [
  { name: "Ananya R.", text: "The anti-tarnish claim is real — I’ve worn my earrings daily for six months, still gold." },
  { name: "Priya S.", text: "Ordered the bracelet stack for my sister’s birthday. Packaging felt genuinely premium." },
  { name: "Meera K.", text: "Customer support helped me track and re-deliver my order within a day. Excellent service." },
];

const categoryPhoto = (slug) => CATEGORIES.find((c) => c.slug === slug)?.img;

/**
 * The first products people see: everything marked "Featured" in the admin,
 * topped up with one piece from each other category so there are always eight.
 */
function pickFeatured(products, count = 8) {
  const picks = products.filter((p) => p.featured).slice(0, count);
  const fresh = (p, key) => !picks.some((x) => key(x) === key(p));
  const add = (test) => products.forEach((p) => { if (picks.length < count && !picks.includes(p) && test(p)) picks.push(p); });
  add((p) => fresh(p, (x) => x.category) && fresh(p, (x) => x.images[0]));
  add((p) => fresh(p, (x) => x.images[0]));
  add(() => true);
  return picks;
}

/** A plain shelf of products. */
function Shelf({ id, title, note, href, products }) {
  return (
    <section id={id}>
      <SectionHeader title={title} note={note} viewAllHref={href} />
      <ResponsiveRow items={products} keyFn={(p) => p.id} renderItem={(p) => <ProductCard product={p} />} />
    </section>
  );
}

/** A shelf led by one large photo that opens like a locket. */
function Feature({ id, slug, title, note, products, flip }) {
  const href = `/shop?category=${slug}`;
  return (
    <section id={id} className="grid lg:grid-cols-12 gap-x-10 gap-y-8 items-end">
      <Link href={href} tabIndex={-1} aria-hidden="true" className={`lg:col-span-4 block ${flip ? "lg:order-2" : ""}`}>
        <img src={categoryPhoto(slug)} alt="" loading="lazy" onError={onImgError} className="locket w-full aspect-[16/10] sm:aspect-[2/1] lg:aspect-[3/4] object-cover" />
      </Link>
      <div className="lg:col-span-8 min-w-0">
        <SectionHeader title={title} note={note} viewAllHref={href} />
        <ResponsiveRow items={products} keyFn={(p) => p.id} itemWidthClass={THREE_UP} renderItem={(p) => <ProductCard product={p} />} />
      </div>
    </section>
  );
}

export default function Home() {
  const products = useStore((s) => s.products);
  const byCat = (slug, n = 6) => products.filter((p) => inCategory(p, slug)).slice(0, n);
  const buy1get2 = products.filter((p) => p.buy1get2).slice(0, 4);
  const newArrivals = products.filter((p) => p.newArrival).slice(0, 4);
  const featured = products.filter((p) => p.featured).slice(0, 4);

  const topPicks = pickFeatured(products);

  const wrap = "max-w-7xl mx-auto px-6";
  const gap = "space-y-20 sm:space-y-28";

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="on-dark bg-plum">
        <div className={`${wrap} grid lg:grid-cols-[1.08fr_1fr] lg:min-h-[min(720px,calc(100svh-156px))]`}>
          <div className="relative h-[40svh] min-h-[310px] max-h-[460px] sm:max-h-none sm:h-[520px] lg:h-auto lg:order-2 -mx-6 lg:mx-0">
            <HeroPendant src={HERO_PHOTO} alt="Woman wearing a fine gold necklace and ring" />
          </div>
          <div className="self-center pb-14 lg:py-16">
            <h1 className="rise font-display text-[min(7.7vw,3.3rem)] lg:text-[min(3.95vw,3.5rem)] leading-[1.12] mb-6">
              {["Jewellery made", "to be worn every day,", "not kept for someday."].map((line, i) => (
                <span key={line} style={{ "--i": i }}><span>{line} </span></span>
              ))}
            </h1>
            <p className="text-lg sm:text-xl leading-relaxed text-ink/85 max-w-[34ch] mb-8">
              Anti-tarnish, 18k gold-plated pieces crafted for everyday elegance — stack it, gift it, keep it forever.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="btn-primary px-8 py-3.5">Shop now</Link>
              <Link href="/shop?category=gift-hampers" className="btn-outline px-8 py-3.5">Gift collections</Link>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      {topPicks.length > 0 && (
        <section id="featured" className={`${wrap} pt-12 pb-16 sm:pt-16 sm:pb-24`}>
          <SectionHeader title="Featured pieces" note="A few favourites to start with" viewAllHref="/shop" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-9 sm:gap-y-12">
            {topPicks.map((p, i) => (
              <div key={p.id} className={i > 5 ? "hidden lg:block" : ""}><ProductCard product={p} /></div>
            ))}
          </div>
        </section>
      )}

      {/* HEADLINE OFFER */}
      <section className="on-dark bg-rani">
        <div className={`${wrap} py-8 sm:py-10 flex flex-col md:flex-row md:items-center gap-6 md:gap-12`}>
          <h2 className="font-display text-2xl sm:text-3xl leading-tight flex-1">{HERO_SLIDE.title}</h2>
          <div className="shrink-0"><div className="text-ink/80">Total gifts worth</div><div className="text-3xl font-semibold text-bronze-light">₹4,999/-</div></div>
          <Link href="/shop?category=bracelets" className="btn-primary px-7 py-3 shrink-0 self-start md:self-auto">{HERO_SLIDE.cta}</Link>
        </div>
      </section>

      {products.length === 0 && (
        <p role="status" className={`${wrap} pt-10 text-center text-ink/75`}>Loading the latest collection…</p>
      )}

      {/* SHOP BY COLLECTION: charms on a chain */}
      <section id="section-2" className={`${wrap} pt-16 sm:pt-24`}>
        <SectionHeader title="Shop by collection" />
        <ResponsiveRow
          items={CATEGORIES}
          keyFn={(c) => c.slug}
          itemWidthClass="w-[36vw] xs:w-[30vw] sm:w-[168px]"
          trackClass="pb-4"
          before={<div className="chain-line absolute top-0 inset-x-0 -mx-6 sm:mx-0" aria-hidden="true" />}
          renderItem={(c, i) => (
            <Hang className="pt-1.5">
              <Link href={`/shop?category=${c.slug}`} className="group block text-center">
                <div className="thread" style={{ height: [36, 84, 56, 104, 44][i % 5] }} />
                <div className="bead w-3 h-3 mx-auto -mb-0.5" />
                <div className="rounded-full p-1 border-2 border-bronze transition-colors group-hover:border-plum">
                  <img src={c.img} onError={onImgError} alt="" loading="lazy" className="w-full aspect-square rounded-full object-cover" />
                </div>
                <div className="mt-3 leading-snug group-hover:underline underline-offset-4">{c.name}</div>
              </Link>
            </Hang>
          )}
        />
      </section>

      <div className={`${wrap} ${gap} py-16 sm:py-24`}>
        {/* BUILD YOUR BUNDLE: swing tags */}
        <section id="section-1" className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] gap-10 items-center">
          <div>
            <h2 className="section-title">Build your bundle</h2>
            <p className="mt-2 text-ink/75 max-w-[30ch]">Mix and match your favourites, and save on the set.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-6">
            {BUNDLES.map((b, i) => (
              <Hang key={b.label}>
                <div className="thread h-9 -mb-5 relative z-10" />
                <Link href={b.href || "/shop"} className={`tag block text-center px-3 pt-16 pb-9 transition-[filter] hover:brightness-95 ${["bg-rani text-paper", "bg-bronze-light", "bg-plum text-paper", "bg-orchid"][i % 4]}`}>
                  <span className="block leading-snug">{b.label}</span>
                  <span className="block text-[1.75rem] leading-tight font-semibold mt-1">{b.price}</span>
                </Link>
              </Hang>
            ))}
          </div>
        </section>

        {buy1get2.length > 0 && <Shelf id="section-3" title="Buy 1 Get 2" note="For a limited time" href="/shop" products={buy1get2} />}
        {byCat("bracelets-thin").length > 0 && <Feature id="section-4" slug="bracelets-thin" title="Baby size and thin wrist bracelets" note="For delicate wrists" products={byCat("bracelets-thin")} />}
      </div>

      {byCat("watches").length > 0 && (
        <div className="on-dark bg-plum">
          <div className={`${wrap} py-16 sm:py-24`}>
            <Shelf id="section-5" title="Watches" note="Timeless" href="/shop?category=watches" products={byCat("watches")} />
          </div>
        </div>
      )}

      <div className={`${wrap} ${gap} py-16 sm:py-24`}>
        {products.length > 0 && <Shelf id="section-6" title="New arrivals" note="Fresh in" href="/shop" products={newArrivals.length ? newArrivals : featured} />}
        {byCat("phone-accessories").length > 0 && <Shelf id="section-14" title="Phone accessories" note="Crystal charms and slings for your phone" href="/shop?category=phone-accessories" products={[...byCat("phone-charms", 4), ...byCat("phone-slings", 4)]} />}
        {byCat("earrings").length > 0 && <Feature id="section-7" flip slug="earrings" title="Anti-tarnish earrings" note="Sparkle daily" products={byCat("earrings")} />}
        {byCat("necklaces").length > 0 && <Shelf id="section-8" title="Necklaces" note="Because your neck deserves it" href="/shop?category=necklaces" products={byCat("necklaces")} />}
        {byCat("rings").length > 0 && <Feature id="section-9" slug="rings" title="Rings" note="A little reminder to love yourself" products={byCat("rings")} />}
        {byCat("bracelets").length > 0 && <Shelf id="section-10" title="Bracelets" note="Twinkle on your wrist" href="/shop?category=bracelets" products={byCat("bracelets")} />}
        {byCat("four-leaf").length > 0 && <Shelf id="section-11" title="Four Leaf" note="Lucky charm" href="/shop?category=four-leaf" products={byCat("four-leaf")} />}
      </div>

      {byCat("gift-hampers").length > 0 && (
        <div className="on-gold bg-bronze-light">
          <div className={`${wrap} py-16 sm:py-24`}>
            <Feature id="section-12" flip slug="gift-hampers" title="Gift hampers" note="Gifting made easy" products={byCat("gift-hampers", 12)} />
          </div>
        </div>
      )}

      {byCat("mens").length > 0 && (
        <div className={`${wrap} pt-16 sm:pt-24`}>
          <Shelf id="section-13" title="Men’s collection" note="For him" href="/shop?category=mens" products={byCat("mens")} />
        </div>
      )}

      {/* TESTIMONIALS */}
      <section className={`${wrap} pt-20 sm:pt-28`}>
        <h2 className="section-title mb-10 sm:mb-14">Let customers speak for us</h2>
        <div className="grid md:grid-cols-3 gap-x-12 gap-y-12">
          {REVIEWS.map((t, i) => (
            <figure key={t.name} className={["", "md:mt-14", "md:mt-28"][i]}>
              <blockquote className="font-display text-[1.45rem] leading-[1.38]">&ldquo;{t.text}&rdquo;</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span className="font-medium">{t.name}</span>
                <span className="flex gap-0.5 text-bronze" role="img" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, n) => <Star key={n} size={16} fill="currentColor" aria-hidden="true" />)}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
