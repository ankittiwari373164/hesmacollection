import { moneyFmt } from "@/lib/store";

const BEADS = 14;

/** Free-shipping progress: the closer the bag gets, the more beads are strung. */
export default function ShippingStrand({ subtotal, threshold }) {
  if (!threshold) return null;
  const left = Math.max(0, threshold - subtotal);
  const strung = left ? Math.min(BEADS - 1, Math.floor((subtotal / threshold) * BEADS)) : BEADS;
  return (
    <div className="mb-10">
      <p className="mb-3">
        {left ? <>Add <b className="font-semibold">{moneyFmt(left)}</b> more and shipping is free.</> : <b className="font-semibold">You have free shipping on this order.</b>}
      </p>
      <div className="relative flex items-center justify-between" aria-hidden="true">
        <span className="absolute inset-x-1 h-px bg-bronze/50" />
        {Array.from({ length: BEADS }).map((_, i) => {
          const on = i < strung;
          const end = i === BEADS - 1;
          return (
            <span key={`${i}-${on}`} style={{ "--i": i }} className={`relative rounded-full ${end ? "w-6 h-6" : "w-3.5 h-3.5"} ${on ? `bead string-on ${end ? "bead-pearl" : ""}` : "bg-ivory"}`}>
              {!on && <span className="bead-empty absolute inset-0 rounded-full" />}
            </span>
          );
        })}
      </div>
    </div>
  );
}
