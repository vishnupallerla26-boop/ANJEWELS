"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useStore } from "@/app/components/StoreContext";
import { supabase } from "@/lib/supabase";

function money(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function CartPage() {
  const router = useRouter();
  const { cart, subtotal, updateCartQty, removeFromCart } = useStore();
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [appliedCode, setAppliedCode] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [couponErr, setCouponErr] = useState(false);

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = afterDiscount >= 1999 || afterDiscount === 0 ? 0 : 99;
  const total = afterDiscount + shipping;

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCouponMsg("");
    setCouponErr(false);
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCouponErr(true);
      setCouponMsg(data.error || "Invalid coupon code.");
      setDiscount(0);
      setAppliedCode("");
      return;
    }
    setDiscount(data.discount);
    setAppliedCode(data.coupon.code);
    setCouponMsg(`Applied ${data.coupon.code} — saved ${money(data.discount)}.`);
  }

  async function proceedToCheckout() {
    const checkoutPath = appliedCode
      ? `/checkout?coupon=${encodeURIComponent(appliedCode)}`
      : "/checkout";
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      router.push(checkoutPath);
      return;
    }
    router.push(`/login?next=${encodeURIComponent(checkoutPath)}`);
  }

  return (
    <main className="catalog">
      <Link href="/category/all" className="back">
        ← Continue shopping
      </Link>
      <p className="eyebrow">YOUR SELECTION</p>
      <h1>Shopping bag</h1>

      {cart.length === 0 ? (
        <div className="emptyState">
          <p>Your bag is currently empty.</p>
          <Link className="button dark" href="/category/all">
            Explore jewellery →
          </Link>
        </div>
      ) : (
        <div className="cartLayout">
          <div className="cartList">
            {cart.map((item) => (
              <div className="cartRow" key={item.productId}>
                <Link href={`/product/${item.productId}`} className="cartThumb">
                  <img src={item.image} alt={item.name} />
                </Link>
                <div className="cartInfo">
                  <small>{item.category}</small>
                  <Link href={`/product/${item.productId}`}>
                    <b>{item.name}</b>
                  </Link>
                  <div className="price">{money(item.price)}</div>
                  <div className="cartControls">
                    <div className="qtyControl">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="authTextBtn adminDangerLink"
                      onClick={() => removeFromCart(item.productId)}
                    >
                      <Trash2 size={13} style={{ verticalAlign: "middle" }} />{" "}
                      Remove
                    </button>
                  </div>
                </div>
                <div className="cartLineTotal">
                  {money(item.price * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <aside className="summaryCard">
            <h2>Order summary</h2>
            <form className="couponForm" onSubmit={applyCoupon}>
              <input
                type="text"
                placeholder="Coupon code (e.g. WELCOME10)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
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
                  <span>Discount ({appliedCode})</span>
                  <b>−{money(discount)}</b>
                </div>
              )}
              <div>
                <span>Shipping</span>
                <b>{shipping === 0 ? "FREE" : money(shipping)}</b>
              </div>
              <div className="summaryTotal">
                <span>Total</span>
                <b>{money(total)}</b>
              </div>
            </div>

            <button
              type="button"
              onClick={proceedToCheckout}
              className="button dark"
              style={{ width: "100%" }}
            >
              Proceed to secure checkout →
            </button>
            <p className="muted" style={{ marginTop: 12, fontSize: 11 }}>
              UPI, Cards & Net Banking accepted · Cash on delivery unavailable
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
