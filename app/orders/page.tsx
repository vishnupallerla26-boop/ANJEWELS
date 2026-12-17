"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { OrderRecord } from "@/lib/store";

function money(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function OrdersTrackPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [filterNum, setFilterNum] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchMyOrders = useCallback(async (token: string) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/orders/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setOrders([]);
        setErrorMsg(data.error || "Unable to load your orders.");
        return;
      }
      setOrders(data.orders || []);
    } catch {
      setErrorMsg("Unable to load your orders right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    try {
      localStorage.removeItem("anjewels_recent_orders_v1");
    } catch {
      // Ignore storage cleanup errors
    }

    const qNum = new URLSearchParams(window.location.search).get("orderNumber");
    if (qNum) setFilterNum(qNum);

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data.session;
      const token = session?.access_token ?? null;
      setAccessToken(token);
      setUserEmail(session?.user?.email ?? null);
      setAuthChecked(true);
      if (token) {
        fetchMyOrders(token);
      } else {
        router.replace("/login?next=%2Forders");
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const token = session?.access_token ?? null;
      setAccessToken(token);
      setUserEmail(session?.user?.email ?? null);
      setAuthChecked(true);
      if (token) {
        fetchMyOrders(token);
      } else {
        setOrders([]);
        router.replace("/login?next=%2Forders");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [fetchMyOrders, router]);

  const visibleOrders = useMemo(() => {
    const q = filterNum.trim().toUpperCase();
    if (!q) return orders;
    return orders.filter((o) => o.orderNumber.toUpperCase().includes(q));
  }, [orders, filterNum]);

  if (!authChecked) {
    return (
      <main className="catalog">
        <Link href="/" className="back">
          ← ANJEWELS
        </Link>
        <p className="eyebrow">MY ORDERS</p>
        <h1>Your orders</h1>
        <p className="muted">Checking your session...</p>
      </main>
    );
  }

  if (!accessToken) {
    return (
      <main className="catalog">
        <Link href="/" className="back">
          ← ANJEWELS
        </Link>
        <p className="eyebrow">MY ORDERS</p>
        <h1>Sign in to view your orders</h1>
        <p>
          Order history and tracking details are visible only after signing in
          to your account.
        </p>
        <div className="authActions">
          <Link href="/login?next=%2Forders" className="button dark">
            Sign in to view orders →
          </Link>
          <Link href="/category/all" className="button outline">
            Continue shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← ANJEWELS
      </Link>
      <p className="eyebrow">MY ORDERS</p>
      <h1>Your orders</h1>
      <p className="muted">
        Signed in as <b>{userEmail}</b>
      </p>

      {orders.length > 0 && (
        <div className="trackForm">
          <input
            type="search"
            value={filterNum}
            onChange={(e) => setFilterNum(e.target.value)}
            placeholder="Filter by order number (e.g. ANJ-1001)"
          />
          {filterNum && (
            <button
              type="button"
              className="button outline"
              onClick={() => setFilterNum("")}
            >
              Show all
            </button>
          )}
        </div>
      )}

      {errorMsg && <p className="authError">{errorMsg}</p>}
      {loading && <p className="muted">Loading your orders...</p>}

      {!loading && orders.length === 0 && !errorMsg && (
        <div className="emptyState">
          <p>You have not placed any orders yet.</p>
          <Link href="/category/all" className="button dark">
            Start shopping →
          </Link>
        </div>
      )}

      {!loading && orders.length > 0 && visibleOrders.length === 0 && (
        <div className="emptyState">
          <p>No order matches “{filterNum}”.</p>
        </div>
      )}

      <div className="adminList" style={{ marginTop: 24 }}>
        {visibleOrders.map((order) => (
          <section className="trackResult" style={{ marginTop: 0 }} key={order.id}>
            <div className="trackHeader">
              <div>
                <small className="eyebrow">ORDER {order.orderNumber}</small>
                <h2>Status: {order.status.replace("_", " ").toUpperCase()}</h2>
                <p className="muted">
                  Placed on {new Date(order.createdAt).toLocaleString("en-IN")} ·
                  Total {money(order.total)} · {order.paymentMethod.toUpperCase()}
                </p>
              </div>
              {order.trackingNumber && (
                <div className="trackCourierBox">
                  <small>COURIER TRACKING</small>
                  <b>{order.trackingNumber}</b>
                  {order.trackingUrl && (
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="authTextBtn"
                    >
                      Open courier link →
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="timeline">
              {order.events.map((ev, i) => (
                <div className="timelineItem" key={`${ev.createdAt}-${i}`}>
                  <b>{ev.status.replace("_", " ").toUpperCase()}</b>
                  <span>{ev.note}</span>
                  <small>{new Date(ev.createdAt).toLocaleString("en-IN")}</small>
                </div>
              ))}
            </div>

            <h3 style={{ marginTop: 24 }}>Items in this order</h3>
            <div className="checkoutItems" style={{ maxWidth: 520 }}>
              {order.items.map((item) => (
                <div className="checkoutItem" key={item.productId}>
                  <img src={item.image} alt={item.productName} />
                  <div>
                    <b>{item.productName}</b>
                    <small>Qty {item.quantity}</small>
                  </div>
                  <span>{money(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
