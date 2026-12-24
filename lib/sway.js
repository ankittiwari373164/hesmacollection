import { reducedMotion } from "./motion";

// One shared physics loop for every hanging thing. Each item is a damped
// pendulum: scrolling the page or brushing past with the pointer gives it a
// push, and it settles by itself. The loop stops when everything is still.
const items = new Set();
const MAX = 5.5; // degrees: enough to feel alive, never enough to collide
let raf = 0;
let lastY = 0;
let observer;

function tick() {
  let moving = false;
  for (const it of items) {
    if (!it.visible) continue;
    it.v += -it.k * it.a - 0.045 * it.v;
    it.a = Math.max(-MAX, Math.min(MAX, it.a + it.v));
    if (Math.abs(it.a) === MAX) it.v = 0;
    if (Math.abs(it.a) + Math.abs(it.v) > 0.02) moving = true;
    else it.a = it.v = 0;
    it.el.style.transform = it.a ? `rotate(${it.a.toFixed(3)}deg)` : "";
  }
  raf = moving ? requestAnimationFrame(tick) : 0;
}

function push(it, amount) {
  it.v = Math.max(-0.7, Math.min(0.7, it.v + amount));
  if (!raf) raf = requestAnimationFrame(tick);
}

function onScroll() {
  const dy = Math.max(-60, Math.min(60, window.scrollY - lastY));
  lastY = window.scrollY;
  for (const it of items) if (it.visible) push(it, dy * 0.0035 * it.side);
}

export function hang(el) {
  if (reducedMotion()) return () => {};
  if (!items.size) {
    lastY = window.scrollY;
    window.addEventListener("scroll", onScroll, { passive: true });
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const it = [...items].find((i) => i.el === e.target);
        if (!it) continue;
        it.visible = e.isIntersecting;
        if (e.isIntersecting && !it.met) { it.met = true; push(it, 0.45 * it.side); }
      }
    });
  }
  // Slightly different lengths and strengths, so nothing moves in lockstep.
  const n = items.size;
  const it = { el, a: 0, v: 0, k: 0.009 + (n % 4) * 0.0022, side: 0.7 + (n % 3) * 0.15, visible: false, met: false };
  items.add(it);
  observer.observe(el);
  const enter = (e) => {
    const r = el.getBoundingClientRect();
    push(it, e.clientX < r.left + r.width / 2 ? -0.45 : 0.45);
  };
  el.addEventListener("pointerenter", enter);
  return () => {
    el.removeEventListener("pointerenter", enter);
    observer.unobserve(el);
    items.delete(it);
    if (!items.size) { window.removeEventListener("scroll", onScroll); observer.disconnect(); }
  };
}
