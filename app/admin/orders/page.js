"use client";
import { useEffect, useState } from "react";
import { useStore, moneyFmt } from "@/lib/store";
import { isAwaiting, isTestPayment } from "@/lib/payment";

const STATUSES = ["Placed", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];

export default function AdminOrdersPage() {
  const orders = useStore((s) => s.orders);
  const fetchOrders = useStore((s) => s.fetchOrders);
  const ordersError = useStore((s) => s.ordersError);
  const updateOrderStatus = useStore((s) => s.updateOrderStatus);
  const [expanded, setExpanded] = useState(null);
  const [notes, setNotes] = useState({}); // order id -> result of the last change

  async function changeStatus(o, status) {
    if (status !== "Placed" && !window.confirm(`Mark #${o.id} as ${status}? The customer will get an email.`)) return;
    setNotes((n) => ({ ...n, [o.id]: "Saving…" }));
    const r = await updateOrderStatus(o.id, status);
    const note = !r.ok ? `Not saved: ${r.message}` : r.email === "sent" ? `Saved. Email sent to ${o.shipping.email}.` : r.email === "failed" ? `Saved, but the email was not sent: ${r.message}` : "Saved.";
    setNotes((n) => ({ ...n, [o.id]: note }));
  }

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  return (
    <div>
      <h1 className="font-display text-3xl mb-8">Orders</h1>
      {ordersError && <p role="alert" className="text-oxblood mb-4">{ordersError}</p>}
      {orders.length === 0 && !ordersError && <p className="text-sm text-ink/50">No orders placed yet.</p>}
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="border border-taupe rounded-sm">
            <button onClick={() => setExpanded(expanded === o.id ? null : o.id)} className="w-full flex flex-wrap justify-between items-center gap-3 px-5 py-4 text-left">
              <span className="text-sm font-medium">#{o.id}</span>
              <span className="text-xs text-ink/50">{new Date(o.createdAt).toLocaleString("en-IN")}</span>
              <span className="text-xs">{o.shipping.name}</span>
              <span className="text-sm">{moneyFmt(o.total)}</span>
              <span className={`text-sm ${isAwaiting(o) || isTestPayment(o) ? "text-oxblood font-medium" : ""}`}>{o.paymentMethod === "cod" ? "COD" : o.paymentStatus}</span>
              {isAwaiting(o) ? <span className="text-sm">Not paid, do not ship</span> : <select
                value={o.status}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => changeStatus(o, e.target.value)}
                className="border border-taupe rounded-sm text-xs px-2 py-1 bg-white"
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>}
            </button>
            {notes[o.id] && <p role="status" className="px-5 pb-3 text-sm">{notes[o.id]}</p>}
            {expanded === o.id && (
              <div className="border-t border-taupe px-5 py-4 text-sm space-y-3 bg-parchment/50">
                <div>
                  <div className="text-xs eyebrow mb-1">Shipping to</div>
                  {o.shipping.name}, {o.shipping.address1}, {o.shipping.city}, {o.shipping.state} - {o.shipping.pincode} · {o.shipping.phone}
                </div>
                <div>
                  <div className="text-xs eyebrow mb-1">Items</div>
                  {o.items.map((it) => (
                    <div key={it.productId} className="flex justify-between"><span>{it.name} × {it.qty}</span><span>{moneyFmt(it.price * it.qty)}</span></div>
                  ))}
                </div>
                <div className="text-xs text-ink/60">Payment status: {o.paymentStatus} {o.paymentId ? `(Razorpay ${o.paymentId})` : ""} {o.coupon ? `· Coupon: ${o.coupon}` : ""}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
