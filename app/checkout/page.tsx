"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, MessageCircle, ShieldCheck } from "lucide-react";
import { useStore } from "@/app/components/StoreContext";
import { supabase } from "@/lib/supabase";
import type { OrderRecord } from "@/lib/store";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function money(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

const WHATSAPP_NUM =
  (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210").replace(/\D/g, "") ||
  "919876543210";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, subtotal, clearCart } = useStore();

  const [authChecked, setAuthChecked] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [userId, setUserId] = useState<string | undefined>(undefined);

  const [paymentMethod, setPaymentMethod] = useState<
    "upi" | "card" | "netbanking"
  >("upi");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [couponErr, setCouponErr] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [pendingOrder, setPendingOrder] = useState<OrderRecord | null>(null);
  const [upiId, setUpiId] = useState("customer@upi");
  const [cardLast4, setCardLast4] = useState("");
  const [bankName, setBankName] = useState("HDFC Bank");

  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null
  );

  useEffect(() => {
    let active = true;
    const search = window.location.search || "";
    const nextCheckout = `/checkout${search}`;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data.session;
      setAccessToken(session?.access_token ?? null);
      setAuthChecked(true);
      if (!session) {
        router.replace(`/login?next=${encodeURIComponent(nextCheckout)}`);
        return;
      }
      setUserId(session.user.id);
      if (session.user.email) {
        setEmail((prev) => prev || session.user.email || "");
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAccessToken(session?.access_token ?? null);
      setAuthChecked(true);
      if (!session) {
        router.replace(`/login?next=${encodeURIComponent(nextCheckout)}`);
      }
    });

    const urlCoupon = new URLSearchParams(search).get("coupon");
    if (urlCoupon) {
      setCouponInput(urlCoupon);
    }

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const applyCouponCode = async (rawCode: string, currentSubtotal: number) => {
    const trimmed = rawCode.trim();
    if (!trimmed) return;
    setCouponMsg("");
    setCouponErr(false);
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: trimmed, subtotal: currentSubtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCouponErr(true);
      setCouponMsg(data.error || "Invalid coupon code.");
      setDiscount(0);
      setAppliedCoupon("");
      return;
    }
    setDiscount(data.discount);
    setAppliedCoupon(data.coupon.code);
    setCouponMsg(`Applied ${data.coupon.code} (−${money(data.discount)}).`);
  };

  useEffect(() => {
    const urlCoupon = new URLSearchParams(window.location.search).get("coupon");
    if (urlCoupon && subtotal > 0 && !appliedCoupon) {
      setCouponInput(urlCoupon);
      applyCouponCode(urlCoupon, subtotal);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = afterDiscount >= 1999 || afterDiscount === 0 ? 0 : 99;
  const total = afterDiscount + shipping;

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    await applyCouponCode(couponInput, subtotal);
  }

  async function completeVerification(payload: Record<string, unknown>) {
    setBusy(true);
    setErrorMsg("");
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token ?? accessToken;
      if (!token) {
        router.replace("/login?next=%2Fcheckout");
        return;
      }

      const res = await fetch("/api/orders/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Payment verification failed.");
        return;
      }
      const order: OrderRecord = data.order;
      setPendingOrder(null);
      setConfirmedOrder(order);
      clearCart();
    } catch {
      setErrorMsg("Network error while verifying payment.");
    } finally {
      setBusy(false);
    }
  }

  async function loadRazorpayScript(): Promise<boolean> {
    if (window.Razorpay) return true;
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setBusy(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token ?? accessToken;
      if (!token) {
        router.replace("/login?next=%2Fcheckout");
        return;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId,
          items: cart.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          couponCode: appliedCoupon || undefined,
          paymentMethod,
          shippingAddress: {
            name,
            phone,
            email,
            line1,
            line2,
            city,
            state,
            pincode,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to place order.");
        return;
      }

      const order: OrderRecord = data.order;
      if (data.razorpay?.enabled && data.razorpay?.keyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setErrorMsg("Unable to load Razorpay Checkout. Please retry.");
          return;
        }
        const rzp = new window.Razorpay({
          key: data.razorpay.keyId,
          amount: data.razorpay.amount,
          currency: data.razorpay.currency,
          name: "ANJEWELS",
          description: `Order ${order.orderNumber}`,
          order_id: data.razorpay.orderId,
          prefill: { name, email, contact: phone },
          theme: { color: "#b18b54" },
          handler: (response: Record<string, unknown>) => {
            completeVerification({
              orderId: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentMethod: "razorpay",
            });
          },
        });
        rzp.open();
      } else {
        setPendingOrder(order);
      }
    } catch {
      setErrorMsg("Network error while starting checkout.");
    } finally {
      setBusy(false);
    }
  }

  if (!authChecked) {
    return (
      <main className="catalog">
        <p className="eyebrow">SECURE CHECKOUT</p>
        <h1>Checking your account...</h1>
        <p className="muted">Verifying your sign-in before opening payment.</p>
      </main>
    );
  }

  if (!accessToken) {
    return (
      <main className="catalog">
        <p className="eyebrow">SIGN IN REQUIRED</p>
        <h1>Please sign in to place your order</h1>
        <p className="muted">
          Redirecting you to the sign-in page. After logging in, you will be
          taken straight to payment.
        </p>
        <Link href="/login?next=%2Fcheckout" className="button dark">
          Go to sign in →
        </Link>
      </main>
    );
  }

  if (confirmedOrder) {
    const waText = encodeURIComponent(
      `Order Confirmed at ANJEWELS!\nOrder Number: ${confirmedOrder.orderNumber}\nTotal Paid: ${money(
        confirmedOrder.total
      )}\nItems: ${confirmedOrder.items
        .map((i) => `${i.productName} x${i.quantity}`)
        .join(", ")}\nShipping to: ${confirmedOrder.shippingAddress.city}, ${
        confirmedOrder.shippingAddress.pincode
      }`
    );

    return (
      <main className="catalog">
        <div className="confirmBox">
          <CheckCircle2 size={36} color="#4f6840" />
          <p className="eyebrow" style={{ marginTop: 12 }}>
            ORDER CONFIRMED
          </p>
          <h1>Thank you, {confirmedOrder.shippingAddress.name}!</h1>
          <p>
            Your online payment has been verified and your order{" "}
            <b>{confirmedOrder.orderNumber}</b> is now confirmed.
          </p>
          <div className="confirmMeta">
            <div>
              <span>Order Number</span>
              <b>{confirmedOrder.orderNumber}</b>
            </div>
            <div>
              <span>Payment ID</span>
              <b>{confirmedOrder.razorpayPaymentId}</b>
            </div>
            <div>
              <span>Amount Paid</span>
              <b>{money(confirmedOrder.total)}</b>
            </div>
            <div>
              <span>Confirmation</span>
              <b>
                Email receipt prepared for {confirmedOrder.shippingAddress.email}
              </b>
            </div>
          </div>

          <div className="authActions">
            <a
              href={`https://wa.me/${WHATSAPP_NUM}?text=${waText}`}
              target="_blank"
              rel="noreferrer"
              className="button dark"
            >
              <MessageCircle size={15} /> Send confirmation on WhatsApp
            </a>
            <Link
              href={`/orders?orderNumber=${encodeURIComponent(
                confirmedOrder.orderNumber
              )}`}
              className="button outline"
            >
              Track this order
            </Link>
            <Link href="/category/all" className="button outline">
              Continue shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="catalog">
        <Link href="/cart" className="back">
          ← Back to bag
        </Link>
        <p className="eyebrow">SECURE CHECKOUT</p>
        <h1>Your bag is empty</h1>
        <p>Add a jewel to your shopping bag before checking out.</p>
        <Link href="/category/all" className="button dark">
          Browse jewellery →
        </Link>
      </main>
    );
  }

  return (
    <main className="catalog">
      <Link href="/cart" className="back">
        ← Back to bag
      </Link>
      <p className="eyebrow">
        <Lock size={13} /> SECURE ONLINE CHECKOUT
      </p>
      <h1>Complete your order</h1>

      {errorMsg && <p className="authError">{errorMsg}</p>}

      <div className="cartLayout">
        <form className="checkoutForm" onSubmit={handleCheckoutSubmit}>
          <h2>1. Shipping details</h2>
          <div className="adminFormGrid">
            <div>
              <label htmlFor="c-name">Full name *</label>
              <input
                id="c-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ananya Reddy"
              />
            </div>
            <div>
              <label htmlFor="c-phone">Mobile number *</label>
              <input
                id="c-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
            <div className="adminSpan2">
              <label htmlFor="c-email">Email for order confirmation *</label>
              <input
                id="c-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="adminSpan2">
              <label htmlFor="c-line1">Address line 1 *</label>
              <input
                id="c-line1"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="Flat / House No., Building, Street"
              />
            </div>
            <div className="adminSpan2">
              <label htmlFor="c-line2">Landmark / Area (optional)</label>
              <input
                id="c-line2"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                placeholder="Near temple road"
              />
            </div>
            <div>
              <label htmlFor="c-city">City *</label>
              <input
                id="c-city"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Hyderabad"
              />
            </div>
            <div>
              <label htmlFor="c-state">State *</label>
              <input
                id="c-state"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Telangana"
              />
            </div>
            <div>
              <label htmlFor="c-pin">PIN code *</label>
              <input
                id="c-pin"
                required
                pattern="\d{6}"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="500001"
              />
            </div>
          </div>

          <h2 style={{ marginTop: 30 }}>2. Online payment method</h2>
          <div className="paymentOptions">
            <label className="paymentOption">
              <input
                type="radio"
                name="payMethod"
                checked={paymentMethod === "upi"}
                onChange={() => setPaymentMethod("upi")}
              />
              <div>
                <b>UPI (GPay, PhonePe, Paytm, BHIM)</b>
                <small>Instant zero-fee UPI payment</small>
              </div>
            </label>
            <label className="paymentOption">
              <input
                type="radio"
                name="payMethod"
                checked={paymentMethod === "card"}
                onChange={() => setPaymentMethod("card")}
              />
              <div>
                <b>Credit / Debit Card</b>
                <small>Visa, Mastercard, RuPay</small>
              </div>
            </label>
            <label className="paymentOption">
              <input
                type="radio"
                name="payMethod"
                checked={paymentMethod === "netbanking"}
                onChange={() => setPaymentMethod("netbanking")}
              />
              <div>
                <b>Net Banking</b>
                <small>All major Indian banks</small>
              </div>
            </label>
            <div className="paymentOption disabledOption" aria-disabled="true">
              <input type="radio" name="payMethod" disabled />
              <div>
                <b>Cash on Delivery (Unavailable)</b>
                <small>COD is disabled. Prepaid online payment is required.</small>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="button dark"
            style={{ width: "100%", marginTop: 22 }}
            disabled={busy}
          >
            <ShieldCheck size={16} />
            {busy ? "Preparing secure payment..." : `Pay ${money(total)} securely`}
          </button>
        </form>

        <aside className="summaryCard">
          <h2>Your bag ({cart.length})</h2>
          <div className="checkoutItems">
            {cart.map((item) => (
              <div className="checkoutItem" key={item.productId}>
                <img src={item.image} alt={item.name} />
                <div>
                  <b>{item.name}</b>
                  <small>Qty {item.quantity}</small>
                </div>
                <span>{money(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <form className="couponForm" onSubmit={applyCoupon}>
            <input
              type="text"
              placeholder="Coupon code (WELCOME10)"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
            />
            <button type="submit" className="button outline">
              Apply
            </button>
          </form>
          {couponMsg && (
            <p className={couponErr ? "authError" : "authInfo"} style={{ marginTop: 8 }}>
              {couponMsg}
            </p>
          )}

          <div className="summaryLines">
            <div>
              <span>Subtotal</span>
              <b>{money(subtotal)}</b>
            </div>
            {discount > 0 && (
              <div>
                <span>Discount ({appliedCoupon})</span>
                <b>−{money(discount)}</b>
              </div>
            )}
            <div>
              <span>Shipping</span>
              <b>{shipping === 0 ? "FREE" : money(shipping)}</b>
            </div>
            <div className="summaryTotal">
              <span>Payable Total</span>
              <b>{money(total)}</b>
            </div>
          </div>
        </aside>
      </div>

      {pendingOrder && (
        <div className="modalBackdrop">
          <div className="paymentModal" role="dialog" aria-modal="true">
            <p className="eyebrow">ANJEWELS ONLINE GATEWAY</p>
            <h2>Authorize {money(pendingOrder.total)}</h2>
            <p className="muted">
              Order <b>{pendingOrder.orderNumber}</b> · Method:{" "}
              <b>{paymentMethod.toUpperCase()}</b>
            </p>

            {paymentMethod === "upi" && (
              <div className="modalField">
                <label htmlFor="m-upi">UPI ID / VPA</label>
                <input
                  id="m-upi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@okicici"
                />
              </div>
            )}
            {paymentMethod === "card" && (
              <div className="modalField">
                <label htmlFor="m-card">Card number (last 4 digits for verification)</label>
                <input
                  id="m-card"
                  maxLength={19}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value)}
                  placeholder="4242 •••• •••• 4242"
                />
              </div>
            )}
            {paymentMethod === "netbanking" && (
              <div className="modalField">
                <label htmlFor="m-bank">Select bank</label>
                <select
                  id="m-bank"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                >
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India</option>
                  <option>Axis Bank</option>
                  <option>Kotak Mahindra Bank</option>
                </select>
              </div>
            )}

            <div className="authActions" style={{ marginTop: 20 }}>
              <button
                type="button"
                className="button dark"
                disabled={busy}
                onClick={() =>
                  completeVerification({
                    orderId: pendingOrder.id,
                    razorpay_order_id: pendingOrder.razorpayOrderId,
                    razorpay_payment_id: `pay_${paymentMethod}_${Date.now().toString(36)}`,
                    paymentMethod,
                  })
                }
              >
                {busy ? "Verifying payment..." : `Pay ${money(pendingOrder.total)} now`}
              </button>
              <button
                type="button"
                className="button outline"
                disabled={busy}
                onClick={() => setPendingOrder(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
