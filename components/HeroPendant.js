"use client";
import { useEffect, useRef } from "react";
import { onImgError } from "@/lib/imgFallback";
import { reducedMotion } from "@/lib/motion";

/**
 * The hero necklace: a beaded chain with a photo pendant, simulated with
 * Verlet integration. It swings when the page scrolls or the pointer brushes
 * it, and visitors can pick it up and let go. It sleeps when still or off screen.
 */
const HALF = 13; // links on each side of the pendant

function sprite(r, stops) {
  const s = 3;
  const c = document.createElement("canvas");
  c.width = c.height = Math.ceil((r * 2 + 2) * s);
  const g = c.getContext("2d");
  const m = c.width / 2;
  const grad = g.createRadialGradient(m - r * s * 0.35, m - r * s * 0.4, 0, m, m, r * s);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad;
  g.beginPath();
  g.arc(m, m, r * s, 0, 7);
  g.fill();
  return { c, d: r * 2 + 2 };
}

export default function HeroPendant({ src, alt }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const pendantRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const pendant = pendantRef.current;
    const ctx = canvas.getContext("2d");
    const still = reducedMotion();
    const gold = [[0, "#FFF6D6"], [0.35, "#FFC548"], [0.8, "#D08A0F"], [1, "#8F5A00"]];
    const lilac = [[0, "#FFFFFF"], [0.35, "#FFD3E3"], [0.8, "#F0588F"], [1, "#D4145A"]];
    const bead = sprite(3.4, gold);
    const big = sprite(5.4, gold);
    const pearl = sprite(8, lilac);

    let W, H, R, seg, arm, pts, raf = 0, visible = true, quiet = 0, grab = null, last = 0, lag = 0, scrollY = window.scrollY;

    function setup() {
      W = stage.clientWidth;
      H = stage.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W * 0.36, H * 0.335);
      pendant.style.width = pendant.style.height = `${R * 2}px`;
      const cx = W / 2;
      const gap = Math.min(W * 0.46, R * 1.25);
      const drop = H - R * 2 - Math.max(24, H * 0.05) - 14; // where the pendant's loop rests
      arm = R + 14;
      seg = Math.hypot(gap, drop + 12) / HALF;
      pts = [];
      for (let i = 0; i <= HALF * 2; i++) {
        const t = i / HALF - 1; // -1 .. 0 .. 1
        const x = cx + t * gap;
        const y = -12 + (drop + 12) * (1 - Math.abs(t));
        pts.push({ x, y, px: x, py: y, w: i === 0 || i === HALF * 2 ? 0 : i === HALF ? 0.35 : 1 });
      }
      pts.push({ x: cx, y: drop + arm, px: cx, py: drop + arm, w: 0.12 }); // pendant centre
      draw();
      pendant.style.opacity = 1;
    }

    function link(a, b, len) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const w = a.w + b.w;
      if (!w) return;
      const k = (d - len) / d / w;
      a.x += dx * k * a.w; a.y += dy * k * a.w;
      b.x -= dx * k * b.w; b.y -= dy * k * b.w;
    }

    function step() {
      const P = pts[pts.length - 1];
      for (const p of pts) {
        if (!p.w) continue;
        const vx = (p.x - p.px) * 0.988, vy = (p.y - p.py) * 0.988;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + 0.32;
      }
      if (grab) { P.x += (grab.x - P.x) * 0.3; P.y += (grab.y - P.y) * 0.3; }
      for (let n = 0; n < 30; n++) {
        for (let i = 0; i < HALF * 2; i++) link(pts[i], pts[i + 1], seg);
        link(pts[HALF], P, arm);
      }
      return Math.hypot(P.x - P.px, P.y - P.py);
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      // walk the chain at an even spacing and thread a bead at each stop
      const put = (s, x, y) => ctx.drawImage(s.c, x - s.d / 2, y - s.d / 2, s.d, s.d);
      const side = (from, dir) => {
        let carry = 9, n = 0;
        for (let i = 0; i < HALF; i++) {
          const a = pts[from + i * dir], b = pts[from + (i + 1) * dir];
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          while (carry < d) {
            const x = a.x + ((b.x - a.x) * carry) / d, y = a.y + ((b.y - a.y) * carry) / d;
            const kind = n % 12;
            put(kind === 6 ? pearl : kind === 5 || kind === 7 ? big : bead, x, y);
            carry += kind === 5 || kind === 6 ? 12.5 : kind === 4 || kind === 7 ? 9 : 7;
            n++;
          }
          carry -= d;
        }
      };
      side(HALF, -1);
      side(HALF, 1);
      const m = pts[HALF], P = pts[pts.length - 1];
      const ang = Math.atan2(P.y - m.y, P.x - m.x) - Math.PI / 2;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(ang);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#EFAA22";
      ctx.beginPath();
      ctx.ellipse(0, 7, 6, 11, 0, 0, 7);
      ctx.stroke();
      ctx.restore();
      pendant.style.transform = `translate(${P.x - R}px, ${P.y - R}px) rotate(${ang}rad)`;
    }

    function frame(t) {
      lag += Math.min(50, t - (last || t));
      last = t;
      let energy = 1;
      while (lag >= 16.6) { energy = step(); lag -= 16.6; }
      draw();
      quiet = energy < 0.02 && !grab ? quiet + 1 : 0;
      raf = visible && quiet < 40 ? requestAnimationFrame(frame) : 0;
      if (!raf) last = 0;
    }
    function wake() { quiet = 0; if (!raf && visible && !still) raf = requestAnimationFrame(frame); }
    function shove(vx, vy = 0) {
      const P = pts[pts.length - 1];
      P.px -= Math.max(-9, Math.min(9, vx));
      P.py -= Math.max(-5, Math.min(5, vy));
      wake();
    }

    const at = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    let off = { x: 0, y: 0 };
    const down = (e) => {
      const p = at(e), P = pts[pts.length - 1];
      off = { x: P.x - p.x, y: P.y - p.y };
      grab = { x: P.x, y: P.y };
      pendant.setPointerCapture(e.pointerId);
      wake();
    };
    const drag = (e) => { if (grab) { const p = at(e); grab = { x: p.x + off.x, y: p.y + off.y }; wake(); } };
    const up = () => { grab = null; wake(); };
    const brush = (e) => {
      if (grab || e.pointerType === "touch") return;
      const p = at(e), P = pts[pts.length - 1];
      if (Math.hypot(p.x - P.x, p.y - P.y) < R * 1.05) shove(e.movementX * 0.035, 0);
    };
    const scroll = () => { const d = Math.max(-50, Math.min(50, window.scrollY - scrollY)); scrollY = window.scrollY; if (visible) shove(d * 0.012, -d * 0.01); };

    setup();
    const ro = new ResizeObserver(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) { setup(); wake(); } });
    ro.observe(stage);
    if (still) return () => ro.disconnect();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
    io.observe(stage);
    pendant.addEventListener("pointerdown", down);
    pendant.addEventListener("pointermove", drag);
    pendant.addEventListener("pointerup", up);
    pendant.addEventListener("pointercancel", up);
    stage.addEventListener("pointermove", brush);
    window.addEventListener("scroll", scroll, { passive: true });
    shove(5); // arrives already swinging
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      pendant.removeEventListener("pointerdown", down);
      pendant.removeEventListener("pointermove", drag);
      pendant.removeEventListener("pointerup", up);
      pendant.removeEventListener("pointercancel", up);
      stage.removeEventListener("pointermove", brush);
      window.removeEventListener("scroll", scroll);
    };
  }, []);

  return (
    <div ref={stageRef} className="absolute inset-0">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
      <div
        ref={pendantRef}
        className="absolute left-0 top-0 rounded-full p-[7px] opacity-0 transition-opacity duration-500 select-none touch-pan-y cursor-grab active:cursor-grabbing"
        style={{ background: "conic-gradient(from 210deg, #B97708, #FFC548, #FFF3CF, #EFAA22, #A86A05, #FFC548, #FFF3CF, #D08A0F, #B97708)" }}
      >
        <img src={src} alt={alt} onError={onImgError} draggable={false} fetchPriority="high" className="w-full h-full rounded-full object-cover border-[5px] border-rani bg-rani pointer-events-none" />
      </div>
    </div>
  );
}
