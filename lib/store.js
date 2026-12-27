"use client";
import { create } from "zustand";
import { PRODUCTS } from "./seed";
import { supabase, supabaseEnabled } from "./supabaseClient";
import { productFromRow, couponFromRow, settingsFromRow } from "./mappers";
import { isAwaiting } from "./payment";
import { openRazorpay } from "./razorpayCheckout";

const post = (url, body, headers = {}) => fetch(url, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }).then((r) => r.json());

const uid = (p = "") => p + Math.random().toString(36).slice(2, 10);

const OFFLINE = "We could not reach the shop. Please try again.";
let resetFor = ""; // the reset token this tab has already used

const toCustomer = (u) => (u ? { id: u.id, email: u.email, name: u.user_metadata?.name || u.email.split("@")[0], addresses: u.user_metadata?.addresses || [] } : null);

/** Proves to our server who is signed in. */
async function signedIn() {
  const { data } = await supabase.auth.getSession();
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

const DEFAULT_SETTINGS = {
  storeName: "Hesma Collection",
  supportEmail: "care@hesmacollection.com",
  supportPhone: "+91 98765 43210",
  address: "14 Ivory Lane, Zaveri Bazaar, Mumbai, MH 400002",
  codEnabled: true,
  codExtraFee: 0,
  onlinePaymentEnabled: true,
  paymentProvider: "razorpay", // razorpay | stripe
  razorpayKeyId: "",
  stripePublishableKey: "",
  freeShippingThreshold: 999,
  shippingFee: 79,
};

export const useStore = create((set, get) => ({
  // ---------- data source ----------
  dataSource: supabaseEnabled ? "supabase" : "local",
  hydrateFromSupabase: async () => {
    if (!supabaseEnabled) return;
    try {
      const [{ data: prodRows }, { data: couponRows }, { data: settingsRow }] = await Promise.all([
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("coupons").select("*"),
        supabase.from("settings").select("*").eq("id", 1).single(),
      ]);
      set((s) => ({
        dataSource: "supabase",
        products: prodRows?.length ? prodRows.map(productFromRow) : s.products,
        coupons: couponRows?.length ? couponRows.map(couponFromRow) : s.coupons,
        settings: settingsRow ? { ...s.settings, ...settingsFromRow(settingsRow) } : s.settings,
      }));
    } catch (e) {
      console.warn("Supabase hydrate failed, staying on local data:", e.message);
    }
  },

  // ---------- catalog ----------
  // When Supabase is configured we start empty and load real products on
  // mount (see hydrateFromSupabase) instead of showing the demo catalog.
  products: supabaseEnabled ? [] : PRODUCTS,
  addProduct: async (product) => {
    const local = { ...product, id: uid("p_") };
    set((s) => ({ products: [local, ...s.products] }));
    if (!supabaseEnabled) return;
    try {
      const res = await fetch("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(product) });
      const json = await res.json();
      if (json.ok) set((s) => ({ products: s.products.map((p) => (p.id === local.id ? productFromRow(json.data) : p)) }));
    } catch (e) { console.warn(e); }
  },
  updateProduct: async (id, patch) => {
    set((s) => ({ products: s.products.map((pr) => (pr.id === id ? { ...pr, ...patch } : pr)) }));
    if (!supabaseEnabled) return;
    try {
      const merged = { ...get().products.find((p) => p.id === id) };
      await fetch("/api/admin/products", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...merged }) });
    } catch (e) { console.warn(e); }
  },
  deleteProduct: async (id) => {
    set((s) => ({ products: s.products.filter((pr) => pr.id !== id) }));
    if (!supabaseEnabled) return;
    try { await fetch("/api/admin/products", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }); } catch (e) { console.warn(e); }
  },

  // ---------- cart ----------
  // In-memory only (no localStorage) — resets on a hard refresh. See lib/store.js
  // notes: this trades a small UX nicety for zero chance of ever showing stale
  // cached data again.
  cart: [], // { productId, qty }
  addToCart: (productId, qty = 1) =>
    set((s) => {
      const existing = s.cart.find((c) => c.productId === productId);
      if (existing) {
        return { cart: s.cart.map((c) => (c.productId === productId ? { ...c, qty: c.qty + qty } : c)) };
      }
      return { cart: [...s.cart, { productId, qty }] };
    }),
  setQty: (productId, qty) =>
    set((s) => ({
      cart: qty <= 0 ? s.cart.filter((c) => c.productId !== productId) : s.cart.map((c) => (c.productId === productId ? { ...c, qty } : c)),
    })),
  removeFromCart: (productId) => set((s) => ({ cart: s.cart.filter((c) => c.productId !== productId) })),
  clearCart: () => set({ cart: [] }),

  // ---------- wishlist ----------
  wishlist: [],
  toggleWishlist: (productId) =>
    set((s) => ({
      wishlist: s.wishlist.includes(productId) ? s.wishlist.filter((id) => id !== productId) : [...s.wishlist, productId],
    })),

  // ---------- coupons ----------
  coupons: [
    { code: "HESMA10", type: "percent", value: 10, minOrder: 500, active: true, description: "10% off on orders above ₹500" },
    { code: "WELCOME100", type: "flat", value: 100, minOrder: 999, active: true, description: "Flat ₹100 off for new customers" },
  ],
  addCoupon: async (c) => {
    const local = { ...c, code: c.code.toUpperCase() };
    set((s) => ({ coupons: [local, ...s.coupons] }));
    if (!supabaseEnabled) return;
    try { await fetch("/api/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(local) }); } catch (e) { console.warn(e); }
  },
  updateCoupon: async (code, patch) => {
    set((s) => ({ coupons: s.coupons.map((c) => (c.code === code ? { ...c, ...patch } : c)) }));
    if (!supabaseEnabled) return;
    try { await fetch("/api/admin/coupons", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, patch }) }); } catch (e) { console.warn(e); }
  },
  deleteCoupon: async (code) => {
    set((s) => ({ coupons: s.coupons.filter((c) => c.code !== code) }));
    if (!supabaseEnabled) return;
    try { await fetch("/api/admin/coupons", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) }); } catch (e) { console.warn(e); }
  },
  appliedCoupon: null,
  applyCoupon: (code, subtotal) => {
    const c = get().coupons.find((x) => x.code === code.toUpperCase() && x.active);
    if (!c) return { ok: false, message: "Invalid or expired coupon code." };
    if (subtotal < c.minOrder) return { ok: false, message: `Add items worth ₹${c.minOrder - subtotal} more to use this coupon.` };
    set({ appliedCoupon: c });
    return { ok: true, message: `Coupon ${c.code} applied!` };
  },
  removeCoupon: () => set({ appliedCoupon: null }),

  // ---------- auth (customers) ----------
  // Accounts live in Supabase Auth, which also keeps people signed in between
  // visits. Without Supabase (local demo) they last until the page is refreshed.
  users: [],
  currentUser: null,
  authReady: !supabaseEnabled, // false until we know whether someone is signed in
  watchAuth: () => {
    if (!supabaseEnabled) return () => {};
    const { data } = supabase.auth.onAuthStateChange((event, session) => set({ currentUser: toCustomer(session?.user), authReady: true }));
    return () => data.subscription.unsubscribe();
  },
  register: async (user) => {
    if (supabaseEnabled) {
      const made = await post("/api/account/register", user).catch(() => ({ ok: false, message: OFFLINE }));
      return made.ok ? get().login(user.email, user.password) : made;
    }
    if (get().users.find((u) => u.email === user.email)) return { ok: false, message: "An account with this email already exists." };
    const newUser = { ...user, id: uid("u_"), addresses: [] };
    set((s) => ({ users: [...s.users, newUser], currentUser: newUser }));
    return { ok: true };
  },
  login: async (email, password) => {
    if (supabaseEnabled) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return { ok: false, message: error.code === "invalid_credentials" ? "Incorrect email or password. If you haven't signed up yet, create an account first." : error.status === 429 ? "Too many tries. Please wait a minute and try again." : OFFLINE };
      set({ currentUser: toCustomer(data.user) });
      return { ok: true };
    }
    const u = get().users.find((x) => x.email === email && x.password === password);
    if (!u) return { ok: false, message: "Incorrect email or password." };
    set({ currentUser: u });
    return { ok: true };
  },
  logout: async () => {
    set({ currentUser: null, orders: [] });
    if (supabaseEnabled) await supabase.auth.signOut({ scope: "local" });
  },
  requestReset: (email) => post("/api/account/forgot-password", { email }).catch(() => ({ ok: false, message: OFFLINE })),
  /** Swaps the link's one-time token for a session, then saves the new password. */
  resetPassword: async (token, password) => {
    if (!supabaseEnabled) return { ok: false, message: "Password reset is not set up yet." };
    if (resetFor !== token) {
      const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: token });
      if (error) return error.status >= 400 && error.status < 500 && error.status !== 429 ? { ok: false, expired: true } : { ok: false, message: OFFLINE };
      resetFor = token; // the token is spent, so a second try goes straight to saving
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return { ok: false, message: error.code === "same_password" ? "That is your current password. Please choose a new one." : error.code === "weak_password" ? "That password is too easy to guess. Please choose another." : OFFLINE };
    }
    await supabase.auth.signOut({ scope: "others" }); // anyone using the old password is out
    return { ok: true };
  },
  addAddress: async (address) => {
    const user = get().currentUser;
    if (!user) return;
    const addresses = [...(user.addresses || []), { ...address, id: uid("a_") }].slice(-10);
    set({ currentUser: { ...user, addresses } });
    if (supabaseEnabled) {
      const { error } = await supabase.auth.updateUser({ data: { addresses } });
      if (error) set({ currentUser: user });
    }
  },

  // ---------- orders ----------
  orders: [],
  /**
   * Places the order and, for online payment, sees the payment through.
   * Throws a message fit for the customer if it doesn't work out.
   */
  placeOrder: async (order) => {
    const finish = (saved) => {
      const mine = { ...saved, userId: get().currentUser?.id || null };
      set((s) => ({ orders: [mine, ...s.orders.filter((o) => o.id !== mine.id)], cart: [], appliedCoupon: null }));
      if (isAwaiting(mine)) return mine; // the webhook confirms and emails it
      // The emails go out in the background; the thank-you page shows the result.
      const emailed = (ok) => set((s) => ({ orders: s.orders.map((o) => (o.id === mine.id ? { ...o, emailed: ok } : o)) }));
      post("/api/orders/notify", { id: mine.id }).then((j) => emailed(!!j.ok)).catch(() => emailed(false));
      return mine;
    };

    // Local demo without a database: nothing is saved and nothing is charged.
    if (!supabaseEnabled) {
      return finish({ ...order, id: "HES" + Math.floor(100000 + Math.random() * 900000), paymentStatus: "Pending (COD)", status: "Placed", createdAt: new Date().toISOString() });
    }

    const placed = await post("/api/orders", {
      items: order.items.map((i) => ({ productId: i.productId, qty: i.qty })),
      shipping: order.shipping, paymentMethod: order.paymentMethod, coupon: order.coupon, expectedTotal: order.total,
    }, await signedIn()).catch(() => ({ message: "We could not reach the shop. You have not been charged. Please try again." }));
    if (!placed.ok) {
      if (placed.refresh) await get().hydrateFromSupabase();
      throw new Error(placed.message);
    }
    if (!placed.payment) return finish(placed.order);

    const receipt = await openRazorpay(placed);
    const checked = await post("/api/payments/verify", receipt).catch(() => ({}));
    return finish(checked.ok ? checked.order : placed.order);
  },
  /** Every order, for the admin panel only. The server checks the admin login. */
  ordersError: "",
  fetchOrders: async () => {
    if (!supabaseEnabled) return;
    try {
      const json = await (await fetch("/api/admin/orders", { cache: "no-store" })).json();
      if (!json.ok) throw new Error(json.message);
      set((s) => ({
        ordersError: "",
        // Keep what only this browser knows: whether its email went out.
        orders: json.orders.map((o) => {
          const mine = s.orders.find((x) => x.id === o.id);
          return { ...o, ...(mine ? { emailed: mine.emailed } : {}) };
        }),
      }));
    } catch (e) { set({ ordersError: `Orders could not be loaded: ${e.message}` }); }
  },
  /** One order, for a customer who knows its number and email. */
  trackOrder: async (id, email) => {
    if (!supabaseEnabled) {
      const found = get().orders.find((o) => o.id.toLowerCase() === id.trim().toLowerCase() && o.shipping.email.toLowerCase() === email.trim().toLowerCase());
      return found ? { ok: true, order: found } : { ok: false, message: "No order found with those details. Please check and try again." };
    }
    return post("/api/orders/track", { id, email }).catch(() => ({ ok: false, message: "We could not reach the shop. Please try again." }));
  },
  /** The signed-in customer's own orders, from any visit or device. */
  loadMyOrders: async () => {
    if (!supabaseEnabled) return;
    try {
      const json = await (await fetch("/api/orders/mine", { headers: await signedIn(), cache: "no-store" })).json();
      if (json.ok) set((s) => ({ orders: [...json.orders, ...s.orders.filter((o) => !json.orders.some((x) => x.id === o.id))] }));
    } catch (e) { console.warn(e); }
  },
  updateOrderStatus: async (id, status) => {
    const before = get().orders.find((o) => o.id === id)?.status;
    const show = (value) => set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, status: value } : o)) }));
    show(status);
    if (!supabaseEnabled) return { ok: true };
    try {
      const res = await fetch("/api/admin/orders", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      const json = await res.json();
      if (!json.ok) show(before);
      return json;
    } catch (e) {
      show(before);
      return { ok: false, message: "Could not reach the server." };
    }
  },

  // ---------- admin ----------
  // isAdmin is just a UI flag now (not persisted). The real source of truth is
  // the httpOnly session cookie set by /api/admin/login — checkAdminSession()
  // re-verifies against that on every admin page load.
  isAdmin: false,
  adminSessionChecked: false,
  checkAdminSession: async () => {
    try {
      const res = await fetch("/api/admin/session");
      const json = await res.json();
      set({ isAdmin: !!json.ok, adminSessionChecked: true });
    } catch (e) {
      set({ isAdmin: false, adminSessionChecked: true });
    }
  },
  adminLogin: async (password) => {
    try {
      const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const json = await res.json();
      if (json.ok) set({ isAdmin: true, adminSessionChecked: true });
      return json;
    } catch (e) { console.warn(e); return { ok: false }; }
  },
  adminLogout: async () => {
    set({ isAdmin: false, orders: [] }); // leave no customer details behind in this tab
    try { await fetch("/api/admin/logout", { method: "POST" }); } catch (e) { console.warn(e); }
  },

  // ---------- settings ----------
  settings: DEFAULT_SETTINGS,
  updateSettings: async (patch) => {
    const merged = { ...get().settings, ...patch };
    set({ settings: merged });
    if (!supabaseEnabled) return;
    try { await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(merged) }); } catch (e) { console.warn(e); }
  },
}));

export function moneyFmt(n) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}