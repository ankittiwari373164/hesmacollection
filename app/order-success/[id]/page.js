"use client";
import { use } from "react";
import Link from "next/link";
import { useStore, moneyFmt } from "@/lib/store";
import { isAwaiting } from "@/lib/payment";

export default function OrderSuccessPage({ params }) {
  const { id } = use(params);
  const orders = useStore((s) => s.orders);
  const order = orders.find((o) => o.id === id);

  if (!order) {
    return <div className="max-w-2xl mx-auto px-6 py-24 text-center text-ink/80">Order not found.</div>;
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-20 text-center">
      {/* the strand closes: beads thread on, then the pearl */}
      <div aria-hidden="true" className="relative flex items-center justify-center gap-1.5 mb-8">
        <span className="absolute w-56 h-px bg-bronze" />
        {Array.from({ length: 11 }).map((_, i) => (
          <span key={i} style={{ "--i": i * 2 }} className={`bead string-on relative ${i === 5 ? "bead-pearl w-9 h-9 mx-1" : "w-3.5 h-3.5"}`} />
        ))}
      </div>
      <h1 className="page-title mb-3">{isAwaiting(order) ? "We’re confirming your payment" : "Thank you, your order is confirmed"}</h1>
      <p className="text-ink/80 mb-8">
        {isAwaiting(order) ? (
          <>Your order number is <b>#{order.id}</b>. Please don&apos;t pay again. We&apos;ll email {order.shipping.email} as soon as the payment is confirmed, usually within a few minutes.</>
        ) : (
          <>
            Order <b>#{order.id}</b> has been placed.{" "}
            {order.emailed === undefined ? `We're emailing the details to ${order.shipping.email}.`
              : order.emailed ? `We've emailed the details to ${order.shipping.email}.`
              : "Please note your order number. You will need it to track your order."}
          </>
        )}
      </p>
      <div className="bg-parchment p-6 sm:p-7 text-left space-y-3 mb-10">
        {order.items.map((it) => (
          <div key={it.productId} className="flex justify-between text-base">
            <span>{it.name} × {it.qty}</span>
            <span>{moneyFmt(it.price * it.qty)}</span>
          </div>
        ))}
        <div className="border-t border-taupe pt-3 flex justify-between font-medium">
          <span>Total ({order.paymentMethod === "cod" ? "Cash on Delivery" : isAwaiting(order) ? "online" : "paid online"})</span>
          <span>{moneyFmt(order.total)}</span>
        </div>
      </div>
      <div className="flex justify-center gap-4">
        <Link href="/track-order" className="btn-outline px-6 py-3">Track Order</Link>
        <Link href="/shop" className="btn-primary px-6 py-3">Continue Shopping</Link>
      </div>
    </div>
  );
}
