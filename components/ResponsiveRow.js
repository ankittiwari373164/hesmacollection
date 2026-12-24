"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Horizontally scrolling, snap-aligned carousel at every breakpoint.
 * - Touch/trackpad swipe works everywhere (native scroll).
 * - Arrow buttons appear on sm+ screens, only when there is more to see.
 * - Arrows loop: "next" past the last card wraps to the first, and vice versa.
 */
export const FOUR_UP = "w-[44vw] xs:w-[42vw] sm:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-3.75rem)/4)]";
export const THREE_UP = "w-[44vw] xs:w-[42vw] sm:w-[calc((100%-2.5rem)/3)]";

export default function ResponsiveRow({ items, renderItem, keyFn, itemWidthClass = FOUR_UP, trackClass = "", before }) {
  const trackRef = useRef(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setOverflows(el.scrollWidth > el.clientWidth + 4));
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.length]);

  function scrollByPage(direction) {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (direction > 0 && el.scrollLeft >= maxScroll - 4) el.scrollTo({ left: 0, behavior: "smooth" });
    else if (direction < 0 && el.scrollLeft <= 4) el.scrollTo({ left: maxScroll, behavior: "smooth" });
    else el.scrollBy({ left: direction * el.clientWidth, behavior: "smooth" });
  }

  if (!items.length) return null;
  const arrow = "hidden sm:grid place-items-center absolute top-[38%] w-12 h-12 rounded-full bg-paper text-plum border border-plum z-10 transition-colors hover:bg-plum hover:text-paper";

  return (
    <div className="relative">
      {before}
      <div ref={trackRef} className={`flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory -mx-6 px-6 scroll-px-6 scrollbar-hide sm:mx-0 sm:px-0 sm:scroll-px-0 ${trackClass}`}>
        {items.map((item, i) => (
          <div key={keyFn ? keyFn(item) : i} className={`shrink-0 snap-start ${itemWidthClass}`}>{renderItem(item, i)}</div>
        ))}
      </div>
      {overflows && (
        <>
          <button onClick={() => scrollByPage(-1)} aria-label="Previous" className={`${arrow} left-0 -translate-x-1/2`}><ChevronLeft size={22} /></button>
          <button onClick={() => scrollByPage(1)} aria-label="Next" className={`${arrow} right-0 translate-x-1/2`}><ChevronRight size={22} /></button>
        </>
      )}
    </div>
  );
}
