// Browser only. Opens Razorpay's payment window.
const SRC = "https://checkout.razorpay.com/v1/checkout.js";
let loading;

function loadScript() {
  if (window.Razorpay) return Promise.resolve();
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.onload = resolve;
    s.onerror = () => { loading = undefined; s.remove(); reject(new Error("The payment window could not load. Check your connection and try again. You have not been charged.")); };
    document.head.appendChild(s);
  });
  return loading;
}

/** Resolves with Razorpay's signed response, or rejects if the customer closes the window. */
export async function openRazorpay({ payment, order }) {
  await loadScript();
  return new Promise((resolve, reject) => {
    new window.Razorpay({
      key: payment.keyId,
      order_id: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
      name: "Hesma Collection",
      description: `Order ${order.id}`,
      image: `${window.location.origin}/logo-400.png`,
      prefill: { name: order.shipping.name, email: order.shipping.email, contact: `+91${order.shipping.phone}` },
      theme: { color: "#4A0D6B" },
      handler: resolve,
      modal: { confirm_close: true, ondismiss: () => reject(new Error("Payment was not completed. Your bag is still here, so you can try again.")) },
    }).open();
  });
}
