// Shared by browser and server. An online order starts as AWAITING and only
// the server can move it on, after Razorpay confirms the money.
export const AWAITING = "Awaiting payment";
export const isAwaiting = (o) => o.paymentStatus === AWAITING;
export const isPaid = (o) => String(o.paymentStatus || "").startsWith("Paid");
export const isTestPayment = (o) => o.paymentStatus === "Paid (test)";
