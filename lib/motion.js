// Small helpers shared by everything on the site that moves.
export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Sends a copy of the product photo along a curve into whichever bag icon is
 * on screen (header on desktop, tab bar on phones), then nudges the icon.
 */
export function flyToBag(imgEl) {
  if (!imgEl || reducedMotion()) return;
  const target = [...document.querySelectorAll("[data-bag]")].find((el) => el.getClientRects().length);
  if (!target) return;
  const a = imgEl.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const size = Math.min(a.width, 150);
  const x0 = a.left + a.width / 2 - size / 2;
  const y0 = a.top + a.height / 2 - size / 2;
  const dx = b.left + b.width / 2 - size / 2 - x0;
  const dy = b.top + b.height / 2 - size / 2 - y0;

  const ghost = imgEl.cloneNode();
  ghost.removeAttribute("class");
  ghost.alt = "";
  ghost.style.cssText = `position:fixed;left:${x0}px;top:${y0}px;width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;z-index:90;pointer-events:none;box-shadow:0 0 0 3px #E2C27E`;
  document.body.appendChild(ghost);
  const flight = ghost.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(.62)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0.7 },
    ],
    { duration: 720, easing: "cubic-bezier(.45,.05,.35,1)" }
  );
  flight.finished.catch(() => {}).then(() => {
    ghost.remove();
    target.animate(
      [{ transform: "none" }, { transform: "scale(1.3) rotate(-9deg)" }, { transform: "rotate(6deg)" }, { transform: "none" }],
      { duration: 420, easing: "ease-out" }
    );
  });
}
