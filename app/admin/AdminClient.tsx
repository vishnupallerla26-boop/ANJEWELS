"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { categories, type Product } from "@/lib/products";
import type {
  ContactInquiry,
  CouponRecord,
  NewsletterSubscriber,
  OrderRecord,
  OrderStatus,
} from "@/lib/store";

type AdminTab = "products" | "orders" | "coupons" | "customers" | "reports";

type DraftCost = {
  price: string;
  compareAt: string;
  stock: string;
};

type EditDraft = {
  id: string;
  name: string;
  category: string;
  price: string;
  compareAt: string;
  stock: string;
  material: string;
  finish: string;
  occasion: string;
  tag: string;
  image: string;
  extraImages: string;
  description: string;
  featured: boolean;
};

type OrderDraft = {
  status: OrderStatus;
  trackingNumber: string;
  trackingUrl: string;
  note: string;
};

const EMPTY_FORM = {
  name: "",
  category: categories[0],
  price: "",
  compareAt: "",
  stock: "10",
  material: "",
  finish: "",
  occasion: "",
  tag: "",
  image: "",
  extraImages: "",
  description: "",
  featured: true,
};

const ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

function money(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function buildDraftMap(items: Product[]): Record<string, DraftCost> {
  const map: Record<string, DraftCost> = {};
  for (const p of items) {
    map[p.id] = {
      price: String(p.price),
      compareAt: p.compareAt ? String(p.compareAt) : "",
      stock: String(p.stock),
    };
  }
  return map;
}

function buildOrderDrafts(orders: OrderRecord[]): Record<string, OrderDraft> {
  const map: Record<string, OrderDraft> = {};
  for (const o of orders) {
    map[o.id] = {
      status: o.status,
      trackingNumber: o.trackingNumber || "",
      trackingUrl: o.trackingUrl || "",
      note: "",
    };
  }
  return map;
}

export default function AdminClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const [authChecked, setAuthChecked] = useState(false);
  const [adminVerified, setAdminVerified] = useState(false);
  const [accessDeniedMsg, setAccessDeniedMsg] = useState("");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>("products");

  const [items, setItems] = useState<Product[]>(initialProducts);
  const [drafts, setDrafts] = useState<Record<string, DraftCost>>(() =>
    buildDraftMap(initialProducts)
  );
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState<EditDraft | null>(null);
  const [filter, setFilter] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderDrafts, setOrderDrafts] = useState<Record<string, OrderDraft>>({});
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);

  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "percent" as "percent" | "flat",
    value: "10",
    minOrder: "0",
    description: "",
  });

  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const loadAdminBackoffice = useCallback(async (token: string) => {
    try {
      const [ordersRes, couponsRes] = await Promise.all([
        fetch("/api/orders", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/coupons"),
      ]);
      if (ordersRes.ok) {
        const data = await ordersRes.json();
        const loadedOrders: OrderRecord[] = data.orders || [];
        setOrders(loadedOrders);
        setOrderDrafts(buildOrderDrafts(loadedOrders));
        setSubscribers(data.subscribers || []);
        setInquiries(data.inquiries || []);
      }
      if (couponsRes.ok) {
        const cData = await couponsRes.json();
        setCoupons(cData.coupons || []);
      }
    } catch {
      // Non-fatal backoffice fetch failure
    }
  }, []);

  const verifyAndLoadAdmin = useCallback(
    async (token: string) => {
      setAccessDeniedMsg("");
      try {
        const meRes = await fetch("/api/admin/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const meData = await meRes.json();
        if (!meRes.ok || !meData.isAdmin) {
          setAdminVerified(false);
          setAccessDeniedMsg(
            meData.error ||
              "Admin access only. This account does not have administrator permissions."
          );
          setAuthChecked(true);
          return;
        }
        setAdminVerified(true);
        setAuthChecked(true);
        await loadAdminBackoffice(token);
      } catch {
        setAdminVerified(false);
        setAccessDeniedMsg("Unable to verify admin permissions.");
        setAuthChecked(true);
      }
    },
    [loadAdminBackoffice]
  );

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const token = data.session?.access_token ?? null;
      setAccessToken(token);
      setAdminEmail(data.session?.user?.email ?? null);
      if (token) {
        verifyAndLoadAdmin(token);
      } else {
        setAdminVerified(false);
        setAuthChecked(true);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const token = session?.access_token ?? null;
      setAccessToken(token);
      setAdminEmail(session?.user?.email ?? null);
      if (token) {
        verifyAndLoadAdmin(token);
      } else {
        setAdminVerified(false);
        setAccessDeniedMsg("");
        setAuthChecked(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [verifyAndLoadAdmin]);

  const filteredItems = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return items;
    return items.filter((p) =>
      `${p.name} ${p.category} ${p.tag || ""}`.toLowerCase().includes(q)
    );
  }, [items, filter]);

  const salesReport = useMemo(() => {
    const paidOrders = orders.filter((o) =>
      ["paid", "processing", "shipped", "delivered"].includes(o.status)
    );
    const totalRevenue = paidOrders.reduce((s, o) => s + o.total, 0);
    const avgOrder =
      paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;
    const totalStock = items.reduce((s, p) => s + p.stock, 0);
    const lowStock = items.filter((p) => p.stock <= 5);
    const byCategory: Record<string, { units: number; revenue: number }> = {};

    for (const o of paidOrders) {
      for (const line of o.items) {
        if (!byCategory[line.category]) {
          byCategory[line.category] = { units: 0, revenue: 0 };
        }
        byCategory[line.category].units += line.quantity;
        byCategory[line.category].revenue += line.unitPrice * line.quantity;
      }
    }

    return {
      totalRevenue,
      paidCount: paidOrders.length,
      avgOrder,
      totalStock,
      lowStock,
      byCategory,
    };
  }, [orders, items]);

  const customers = useMemo(() => {
    const map: Record<
      string,
      {
        name: string;
        email: string;
        phone: string;
        city: string;
        ordersCount: number;
        totalSpent: number;
      }
    > = {};

    for (const o of orders) {
      const key = o.shippingAddress.email.toLowerCase() || o.shippingAddress.phone;
      if (!map[key]) {
        map[key] = {
          name: o.shippingAddress.name,
          email: o.shippingAddress.email,
          phone: o.shippingAddress.phone,
          city: `${o.shippingAddress.city}, ${o.shippingAddress.state}`,
          ordersCount: 0,
          totalSpent: 0,
        };
      }
      map[key].ordersCount += 1;
      if (o.status !== "cancelled" && o.status !== "refunded") {
        map[key].totalSpent += o.total;
      }
    }
    return Object.values(map);
  }, [orders]);

  function clearMessages() {
    setStatusMsg("");
    setErrorMsg("");
  }

  async function refreshSessionToken(): Promise<string | null> {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token ?? accessToken;
    if (token !== accessToken) setAccessToken(token ?? null);
    return token ?? null;
  }

  async function uploadPhoto(file: File, target: "new" | "edit") {
    clearMessages();
    const token = await refreshSessionToken();
    if (!token) {
      setErrorMsg("Please sign in as admin first.");
      return;
    }
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Image upload failed.");
        return;
      }
      if (target === "new") {
        setForm((prev) => ({
          ...prev,
          image: prev.image ? prev.image : data.url,
          extraImages: prev.image
            ? [prev.extraImages, data.url].filter(Boolean).join(", ")
            : prev.extraImages,
        }));
      } else if (editing) {
        setEditing((prev) =>
          prev
            ? {
                ...prev,
                image: prev.image ? prev.image : data.url,
                extraImages: prev.image
                  ? [prev.extraImages, data.url].filter(Boolean).join(", ")
                  : prev.extraImages,
              }
            : null
        );
      }
      setStatusMsg(`Uploaded image: ${data.url}`);
    } catch {
      setErrorMsg("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleAddJewel(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    const token = await refreshSessionToken();
    if (!token) {
      setErrorMsg("Please sign in as admin first.");
      return;
    }

    setAdding(true);
    try {
      const extraList = form.extraImages
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          price: Number(form.price),
          compareAt: form.compareAt ? Number(form.compareAt) : undefined,
          stock: form.stock !== "" ? Number(form.stock) : 10,
          material: form.material,
          finish: form.finish,
          occasion: form.occasion,
          tag: form.tag,
          image: form.image,
          images: extraList,
          description: form.description,
          featured: form.featured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not add jewel.");
        return;
      }

      const created: Product = data.product;
      setItems((prev) => [created, ...prev]);
      setDrafts((prev) => ({
        ...prev,
        [created.id]: {
          price: String(created.price),
          compareAt: created.compareAt ? String(created.compareAt) : "",
          stock: String(created.stock),
        },
      }));
      setForm(EMPTY_FORM);
      setStatusMsg(`Added "${created.name}" at ${money(created.price)}.`);
    } catch {
      setErrorMsg("Network error while adding jewel.");
    } finally {
      setAdding(false);
    }
  }

  async function handleQuickCostUpdate(id: string) {
    clearMessages();
    const draft = drafts[id];
    if (!draft) return;

    const token = await refreshSessionToken();
    if (!token) {
      setErrorMsg("Please sign in as admin first.");
      return;
    }

    setBusyId(id);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          price: Number(draft.price),
          compareAt: draft.compareAt === "" ? null : Number(draft.compareAt),
          stock: draft.stock === "" ? 0 : Number(draft.stock),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to update cost.");
        return;
      }

      const updated: Product = data.product;
      setItems((prev) => prev.map((p) => (p.id === id ? updated : p)));
      setDrafts((prev) => ({
        ...prev,
        [id]: {
          price: String(updated.price),
          compareAt: updated.compareAt ? String(updated.compareAt) : "",
          stock: String(updated.stock),
        },
      }));
      setStatusMsg(
        `Updated "${updated.name}" cost to ${money(updated.price)}.`
      );
    } catch {
      setErrorMsg("Network error while updating cost.");
    } finally {
      setBusyId(null);
    }
  }

  function startEdit(p: Product) {
    clearMessages();
    setEditing({
      id: p.id,
      name: p.name,
      category: p.category,
      price: String(p.price),
      compareAt: p.compareAt ? String(p.compareAt) : "",
      stock: String(p.stock),
      material: p.material,
      finish: p.finish,
      occasion: p.occasion,
      tag: p.tag || "",
      image: p.image,
      extraImages: p.images.filter((img) => img !== p.image).join(", "),
      description: p.description,
      featured: Boolean(p.featured),
    });
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    clearMessages();

    const token = await refreshSessionToken();
    if (!token) {
      setErrorMsg("Please sign in as admin first.");
      return;
    }

    setBusyId(editing.id);
    try {
      const extraList = editing.extraImages
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch(
        `/api/products/${encodeURIComponent(editing.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: editing.name,
            category: editing.category,
            price: Number(editing.price),
            compareAt:
              editing.compareAt === "" ? null : Number(editing.compareAt),
            stock: editing.stock === "" ? 0 : Number(editing.stock),
            material: editing.material,
            finish: editing.finish,
            occasion: editing.occasion,
            tag: editing.tag,
            image: editing.image,
            images: [editing.image, ...extraList].filter(Boolean),
            description: editing.description,
            featured: editing.featured,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save changes.");
        return;
      }

      const updated: Product = data.product;
      setItems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setDrafts((prev) => ({
        ...prev,
        [updated.id]: {
          price: String(updated.price),
          compareAt: updated.compareAt ? String(updated.compareAt) : "",
          stock: String(updated.stock),
        },
      }));
      setEditing(null);
      setStatusMsg(`Saved updates for "${updated.name}".`);
    } catch {
      setErrorMsg("Network error while saving jewel details.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(`Remove "${p.name}" from the storefront?`)) return;
    clearMessages();

    const token = await refreshSessionToken();
    if (!token) {
      setErrorMsg("Please sign in as admin first.");
      return;
    }

    setBusyId(p.id);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(p.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not remove jewel.");
        return;
      }

      setItems((prev) => prev.filter((item) => item.id !== p.id));
      if (editing?.id === p.id) setEditing(null);
      setStatusMsg(`Removed "${p.name}".`);
    } catch {
      setErrorMsg("Network error while deleting jewel.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleOrderUpdate(orderId: string) {
    clearMessages();
    const draft = orderDrafts[orderId];
    if (!draft) return;
    const token = await refreshSessionToken();
    if (!token) return;

    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not update order.");
        return;
      }
      const updated: OrderRecord = data.order;
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setStatusMsg(`Updated order ${updated.orderNumber} to "${updated.status}".`);
    } catch {
      setErrorMsg("Network error updating order.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    const token = await refreshSessionToken();
    if (!token) return;

    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        code: couponForm.code,
        type: couponForm.type,
        value: Number(couponForm.value),
        minOrder: Number(couponForm.minOrder || 0),
        description: couponForm.description,
        active: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to save coupon.");
      return;
    }
    setCoupons((prev) => {
      const idx = prev.findIndex((c) => c.id === data.coupon.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = data.coupon;
        return copy;
      }
      return [data.coupon, ...prev];
    });
    setCouponForm({
      code: "",
      type: "percent",
      value: "10",
      minOrder: "0",
      description: "",
    });
    setStatusMsg(`Saved coupon ${data.coupon.code}.`);
  }

  async function handleToggleCoupon(c: CouponRecord) {
    clearMessages();
    const token = await refreshSessionToken();
    if (!token) return;
    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ...c, active: !c.active }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to update coupon.");
      return;
    }
    setCoupons((prev) => prev.map((x) => (x.id === c.id ? data.coupon : x)));
    setStatusMsg(
      `${data.coupon.code} is now ${data.coupon.active ? "active" : "paused"}.`
    );
  }

  async function handleDeleteCoupon(id: string) {
    clearMessages();
    const token = await refreshSessionToken();
    if (!token) return;
    const res = await fetch(`/api/coupons?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to delete coupon.");
      return;
    }
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    setStatusMsg("Coupon deleted.");
  }

  async function handleSignOut() {
    clearMessages();
    await supabase.auth.signOut();
    setAccessToken(null);
    setAdminEmail(null);
    setAdminVerified(false);
    setAccessDeniedMsg("");
  }

  if (!authChecked) {
    return (
      <main className="catalog">
        <Link href="/" className="back">
          ← Storefront
        </Link>
        <p className="eyebrow">STORE MANAGEMENT</p>
        <h1>Admin dashboard</h1>
        <p className="muted">Verifying admin permissions...</p>
      </main>
    );
  }

  if (!accessToken) {
    return (
      <main className="catalog">
        <Link href="/" className="back">
          ← Storefront
        </Link>
        <p className="eyebrow">STORE MANAGEMENT</p>
        <h1>Admin dashboard</h1>
        <p>
          Owner access only. Sign in with your admin email and password to
          manage products, upload photos, update costs, review orders, manage
          customers and inspect sales reports.
        </p>
        <div className="adminTiles">
          <div>
            <b>Inventory & costs</b>
            <p>Add, edit, delete jewels, upload images and update pricing.</p>
          </div>
          <div>
            <b>Orders & reports</b>
            <p>Review paid orders, update courier tracking and view sales.</p>
          </div>
        </div>
        <Link className="button dark" href="/login?next=/admin">
          Admin sign in
        </Link>
      </main>
    );
  }

  if (!adminVerified) {
    return (
      <main className="catalog">
        <Link href="/" className="back">
          ← Storefront
        </Link>
        <p className="eyebrow">ACCESS RESTRICTED</p>
        <h1>Admin access only</h1>
        <p>
          Signed in as <b>{adminEmail}</b>.{" "}
          {accessDeniedMsg ||
            "Customer accounts cannot access the Admin Dashboard."}
        </p>
        <p className="muted">
          Store owners: add your admin email to <code>ADMIN_EMAILS</code> in{" "}
          <code>.env.local</code> (or assign <code>role = &apos;admin&apos;</code>{" "}
          in Supabase <code>profiles</code>).
        </p>
        <div className="authActions">
          <Link href="/orders" className="button dark">
            My orders
          </Link>
          <Link href="/" className="button outline">
            Continue shopping
          </Link>
          <button
            type="button"
            className="button outline"
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Storefront
      </Link>
      <div className="adminHeaderRow">
        <div>
          <p className="eyebrow">STORE MANAGEMENT</p>
          <h1>Admin dashboard</h1>
          <p className="muted">
            Signed in as <b>{adminEmail}</b> · {items.length} jewels ·{" "}
            {orders.length} orders
          </p>
        </div>
        <div className="authActions">
          <Link href="/category/all" className="button outline">
            View storefront
          </Link>
          <button
            type="button"
            className="button outline"
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="adminTabs" role="tablist">
        {(
          [
            ["products", `Products (${items.length})`],
            ["orders", `Orders (${orders.length})`],
            ["coupons", `Coupons (${coupons.length})`],
            ["customers", `Customers (${customers.length})`],
            ["reports", "Sales Reports"],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`adminTabBtn ${tab === key ? "active" : ""}`}
            onClick={() => {
              clearMessages();
              setTab(key);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg && <p className="authError">{errorMsg}</p>}
      {statusMsg && <p className="authInfo">{statusMsg}</p>}

      {tab === "products" && (
        <>
          <section className="adminPanel">
            <h2>Add new jewel</h2>
            <form className="adminFormGrid" onSubmit={handleAddJewel}>
              <div>
                <label htmlFor="new-name">Jewel name *</label>
                <input
                  id="new-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Royal Kundan Chandbali"
                />
              </div>

              <div>
                <label htmlFor="new-category">Category *</label>
                <select
                  id="new-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="new-price">Cost / Selling Price (₹) *</label>
                <input
                  id="new-price"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="e.g. 2499"
                />
              </div>

              <div>
                <label htmlFor="new-compare">Compare-at Price / MRP (₹)</label>
                <input
                  id="new-compare"
                  type="number"
                  min={0}
                  step="1"
                  value={form.compareAt}
                  onChange={(e) =>
                    setForm({ ...form, compareAt: e.target.value })
                  }
                  placeholder="Optional (e.g. 3199)"
                />
              </div>

              <div>
                <label htmlFor="new-stock">Available stock</label>
                <input
                  id="new-stock"
                  type="number"
                  min={0}
                  step="1"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="new-tag">Badge / Tag</label>
                <input
                  id="new-tag"
                  type="text"
                  value={form.tag}
                  onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  placeholder="NEW ARRIVAL, BESTSELLER, TRENDING..."
                />
              </div>

              <div>
                <label htmlFor="new-material">Material</label>
                <input
                  id="new-material"
                  type="text"
                  value={form.material}
                  onChange={(e) =>
                    setForm({ ...form, material: e.target.value })
                  }
                  placeholder="e.g. One-gram gold finish"
                />
              </div>

              <div>
                <label htmlFor="new-finish">Finish</label>
                <input
                  id="new-finish"
                  type="text"
                  value={form.finish}
                  onChange={(e) => setForm({ ...form, finish: e.target.value })}
                  placeholder="e.g. Antique gold"
                />
              </div>

              <div>
                <label htmlFor="new-occasion">Occasion</label>
                <input
                  id="new-occasion"
                  type="text"
                  value={form.occasion}
                  onChange={(e) =>
                    setForm({ ...form, occasion: e.target.value })
                  }
                  placeholder="e.g. Bridal & festive"
                />
              </div>

              <div>
                <label htmlFor="new-image">Primary Image URL</label>
                <input
                  id="new-image"
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="Paste https://... or upload below"
                />
              </div>

              <div>
                <label htmlFor="new-upload">Upload product photo</label>
                <input
                  id="new-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadPhoto(f, "new");
                  }}
                />
              </div>

              <div>
                <label htmlFor="new-extra">
                  Additional gallery URLs (comma-separated)
                </label>
                <input
                  id="new-extra"
                  type="text"
                  value={form.extraImages}
                  onChange={(e) =>
                    setForm({ ...form, extraImages: e.target.value })
                  }
                  placeholder="Optional second, third photo URLs"
                />
              </div>

              <div className="adminSpan2">
                <label htmlFor="new-desc">Description</label>
                <textarea
                  id="new-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe the craftsmanship, stones and styling..."
                />
              </div>

              <div className="adminSpan2 adminCheckRow">
                <label className="adminCheckboxLabel">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                  />
                  Feature on Home page
                </label>

                <button className="button dark" type="submit" disabled={adding}>
                  {adding ? "Adding jewel..." : "Add jewel"}
                </button>
              </div>
            </form>
          </section>

          <section className="adminCatalogSection">
            <div className="adminCatalogHead">
              <div>
                <h2>Jewels & cost updates</h2>
                <p className="muted">
                  Update any jewel’s cost, MRP or stock inline and click Update
                  cost.
                </p>
              </div>
              <input
                className="searchInput adminFilterInput"
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter jewels by name or category..."
              />
            </div>

            <div className="adminList">
              {filteredItems.map((p) => {
                const draft = drafts[p.id] || {
                  price: String(p.price),
                  compareAt: p.compareAt ? String(p.compareAt) : "",
                  stock: String(p.stock),
                };
                const isBusy = busyId === p.id;
                const isEditing = editing?.id === p.id;

                return (
                  <article className="adminCard" key={p.id}>
                    <div className="adminCardTop">
                      <div className="adminThumbWrap">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="adminThumb"
                        />
                      </div>
                      <div className="adminCardInfo">
                        <small>{p.category}</small>
                        <h3>
                          {p.name}{" "}
                          {p.tag && (
                            <span className="adminBadge">{p.tag}</span>
                          )}
                        </h3>
                        <p className="muted">
                          Current cost: <b>{money(p.price)}</b>
                          {p.compareAt ? ` · MRP ${money(p.compareAt)}` : ""}
                          {` · Stock ${p.stock} · ${p.images.length} photo(s)`}
                        </p>
                      </div>
                      <div className="adminCardLinks">
                        <Link
                          href={`/product/${p.id}`}
                          className="authTextBtn"
                        >
                          View page
                        </Link>
                        <button
                          type="button"
                          className="authTextBtn"
                          onClick={() =>
                            isEditing ? setEditing(null) : startEdit(p)
                          }
                        >
                          {isEditing ? "Cancel edit" : "Edit details"}
                        </button>
                        <button
                          type="button"
                          className="authTextBtn adminDangerLink"
                          disabled={isBusy}
                          onClick={() => handleDelete(p)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="adminCostRow">
                      <div>
                        <label htmlFor={`price-${p.id}`}>Cost (₹)</label>
                        <input
                          id={`price-${p.id}`}
                          type="number"
                          min={0}
                          step="1"
                          value={draft.price}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, price: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label htmlFor={`compare-${p.id}`}>
                          MRP / Compare-at (₹)
                        </label>
                        <input
                          id={`compare-${p.id}`}
                          type="number"
                          min={0}
                          step="1"
                          value={draft.compareAt}
                          placeholder="None"
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, compareAt: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label htmlFor={`stock-${p.id}`}>Stock</label>
                        <input
                          id={`stock-${p.id}`}
                          type="number"
                          min={0}
                          step="1"
                          value={draft.stock}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, stock: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="button dark"
                        disabled={isBusy}
                        onClick={() => handleQuickCostUpdate(p.id)}
                      >
                        {isBusy ? "Updating..." : "Update cost"}
                      </button>
                    </div>

                    {isEditing && editing && (
                      <form
                        className="adminEditDrawer"
                        onSubmit={handleSaveEdit}
                      >
                        <div className="adminFormGrid">
                          <div>
                            <label>Jewel name *</label>
                            <input
                              type="text"
                              required
                              value={editing.name}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  name: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Category *</label>
                            <select
                              value={editing.category}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  category: e.target.value,
                                })
                              }
                            >
                              {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label>Cost (₹) *</label>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              required
                              value={editing.price}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  price: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Compare-at Price (₹)</label>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              value={editing.compareAt}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  compareAt: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Stock</label>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              value={editing.stock}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  stock: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Tag</label>
                            <input
                              type="text"
                              value={editing.tag}
                              onChange={(e) =>
                                setEditing({ ...editing, tag: e.target.value })
                              }
                            />
                          </div>
                          <div>
                            <label>Material</label>
                            <input
                              type="text"
                              value={editing.material}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  material: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Finish</label>
                            <input
                              type="text"
                              value={editing.finish}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  finish: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Occasion</label>
                            <input
                              type="text"
                              value={editing.occasion}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  occasion: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Primary Image URL</label>
                            <input
                              type="text"
                              value={editing.image}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  image: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div>
                            <label>Upload additional photo</label>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              disabled={uploadingImage}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) uploadPhoto(f, "edit");
                              }}
                            />
                          </div>
                          <div>
                            <label>Extra gallery URLs (comma-separated)</label>
                            <input
                              type="text"
                              value={editing.extraImages}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  extraImages: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="adminSpan2">
                            <label>Description</label>
                            <textarea
                              rows={2}
                              value={editing.description}
                              onChange={(e) =>
                                setEditing({
                                  ...editing,
                                  description: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="adminSpan2 adminCheckRow">
                            <label className="adminCheckboxLabel">
                              <input
                                type="checkbox"
                                checked={editing.featured}
                                onChange={(e) =>
                                  setEditing({
                                    ...editing,
                                    featured: e.target.checked,
                                  })
                                }
                              />
                              Feature on Home page
                            </label>
                            <div className="authActions">
                              <button
                                type="button"
                                className="button outline"
                                onClick={() => setEditing(null)}
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="button dark"
                                disabled={isBusy}
                              >
                                {isBusy ? "Saving..." : "Save details"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {tab === "orders" && (
        <section className="adminCatalogSection">
          <h2>Customer orders</h2>
          {orders.length === 0 ? (
            <p className="muted">
              No orders placed yet. Orders placed via Checkout will appear here.
            </p>
          ) : (
            <div className="adminList">
              {orders.map((o) => {
                const od = orderDrafts[o.id] || {
                  status: o.status,
                  trackingNumber: o.trackingNumber || "",
                  trackingUrl: o.trackingUrl || "",
                  note: "",
                };
                return (
                  <article className="adminCard" key={o.id}>
                    <div className="adminCardTop" style={{ gridTemplateColumns: "1fr auto" }}>
                      <div className="adminCardInfo">
                        <small>
                          {o.orderNumber} · {new Date(o.createdAt).toLocaleString("en-IN")}
                        </small>
                        <h3>
                          {o.shippingAddress.name}{" "}
                          <span className="adminBadge">
                            {o.status.replace("_", " ").toUpperCase()}
                          </span>
                        </h3>
                        <p className="muted">
                          {o.shippingAddress.phone} · {o.shippingAddress.email} ·{" "}
                          {o.shippingAddress.line1}, {o.shippingAddress.city},{" "}
                          {o.shippingAddress.state} - {o.shippingAddress.pincode}
                        </p>
                        <p className="muted" style={{ marginTop: 6 }}>
                          {o.items
                            .map((i) => `${i.productName} × ${i.quantity}`)
                            .join(" · ")}{" "}
                          — Total <b>{money(o.total)}</b> (
                          {o.paymentMethod.toUpperCase()})
                        </p>
                      </div>
                    </div>

                    <div className="adminOrderGrid">
                      <div>
                        <label>Status</label>
                        <select
                          value={od.status}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [o.id]: {
                                ...od,
                                status: e.target.value as OrderStatus,
                              },
                            }))
                          }
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label>Tracking number</label>
                        <input
                          type="text"
                          value={od.trackingNumber}
                          placeholder="AWB / Courier ID"
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [o.id]: { ...od, trackingNumber: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label>Tracking URL</label>
                        <input
                          type="url"
                          value={od.trackingUrl}
                          placeholder="https://..."
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [o.id]: { ...od, trackingUrl: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label>Status note</label>
                        <input
                          type="text"
                          value={od.note}
                          placeholder="Dispatched via Delhivery"
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [o.id]: { ...od, note: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="button dark"
                        disabled={busyId === o.id}
                        onClick={() => handleOrderUpdate(o.id)}
                      >
                        {busyId === o.id ? "Saving..." : "Update order"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === "coupons" && (
        <section className="adminCatalogSection">
          <div className="adminPanel" style={{ marginTop: 0 }}>
            <h2>Create / update coupon</h2>
            <form className="adminFormGrid" onSubmit={handleCreateCoupon}>
              <div>
                <label>Coupon code *</label>
                <input
                  required
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, code: e.target.value })
                  }
                  placeholder="e.g. DIWALI20"
                />
              </div>
              <div>
                <label>Discount type</label>
                <select
                  value={couponForm.type}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      type: e.target.value as "percent" | "flat",
                    })
                  }
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat amount (₹)</option>
                </select>
              </div>
              <div>
                <label>Discount value *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={couponForm.value}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, value: e.target.value })
                  }
                />
              </div>
              <div>
                <label>Minimum order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={couponForm.minOrder}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, minOrder: e.target.value })
                  }
                />
              </div>
              <div className="adminSpan2">
                <label>Description</label>
                <input
                  value={couponForm.description}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="e.g. 20% off festive orders"
                />
              </div>
              <div className="adminSpan2">
                <button type="submit" className="button dark">
                  Save coupon
                </button>
              </div>
            </form>
          </div>

          <h2>Active & saved coupons</h2>
          <div className="adminList">
            {coupons.map((c) => (
              <div className="adminCard" key={c.id}>
                <div
                  className="adminCardTop"
                  style={{ gridTemplateColumns: "1fr auto" }}
                >
                  <div className="adminCardInfo">
                    <small>{c.active ? "ACTIVE" : "PAUSED"}</small>
                    <h3>{c.code}</h3>
                    <p className="muted">
                      {c.description} ·{" "}
                      {c.type === "percent"
                        ? `${c.value}% off`
                        : `${money(c.value)} off`}{" "}
                      · Min order {money(c.minOrder)}
                    </p>
                  </div>
                  <div className="adminCardLinks">
                    <button
                      type="button"
                      className="authTextBtn"
                      onClick={() => handleToggleCoupon(c)}
                    >
                      {c.active ? "Pause" : "Activate"}
                    </button>
                    <button
                      type="button"
                      className="authTextBtn adminDangerLink"
                      onClick={() => handleDeleteCoupon(c.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "customers" && (
        <section className="adminCatalogSection">
          <h2>Customers ({customers.length})</h2>
          {customers.length === 0 ? (
            <p className="muted">No customer orders recorded yet.</p>
          ) : (
            <div className="adminList">
              {customers.map((c) => (
                <div className="adminCard" key={c.email + c.phone}>
                  <b>{c.name}</b>
                  <p className="muted" style={{ margin: "6px 0 0" }}>
                    {c.email} · {c.phone} · {c.city} · {c.ordersCount} order(s)
                    · Total spent <b>{money(c.totalSpent)}</b>
                  </p>
                </div>
              ))}
            </div>
          )}

          <h2 style={{ marginTop: 32 }}>
            Newsletter subscribers ({subscribers.length})
          </h2>
          {subscribers.length === 0 ? (
            <p className="muted">No subscribers yet.</p>
          ) : (
            <div className="adminList">
              {subscribers.map((s) => (
                <div className="adminCard" key={s.id}>
                  <b>{s.email}</b>{" "}
                  <span className="muted">
                    · Subscribed {new Date(s.subscribedAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}

          <h2 style={{ marginTop: 32 }}>
            Contact inquiries ({inquiries.length})
          </h2>
          {inquiries.length === 0 ? (
            <p className="muted">No inquiries yet.</p>
          ) : (
            <div className="adminList">
              {inquiries.map((inq) => (
                <div className="adminCard" key={inq.id}>
                  <b>{inq.name}</b> ({inq.email}
                  {inq.phone ? ` · ${inq.phone}` : ""})
                  <p className="muted" style={{ margin: "8px 0 0" }}>
                    {inq.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "reports" && (
        <section className="adminCatalogSection">
          <h2>Sales & inventory reports</h2>
          <div className="adminTiles">
            <div>
              <small className="eyebrow">PAID REVENUE</small>
              <b style={{ fontSize: 28, display: "block", marginTop: 8 }}>
                {money(salesReport.totalRevenue)}
              </b>
              <p>{salesReport.paidCount} paid / fulfilled order(s)</p>
            </div>
            <div>
              <small className="eyebrow">AVERAGE ORDER VALUE</small>
              <b style={{ fontSize: 28, display: "block", marginTop: 8 }}>
                {money(salesReport.avgOrder)}
              </b>
              <p>Based on completed online checkouts</p>
            </div>
            <div>
              <small className="eyebrow">TOTAL STOCK UNITS</small>
              <b style={{ fontSize: 28, display: "block", marginTop: 8 }}>
                {salesReport.totalStock}
              </b>
              <p>Across {items.length} active jewellery SKUs</p>
            </div>
            <div>
              <small className="eyebrow">LOW STOCK ALERTS (≤ 5)</small>
              <b style={{ fontSize: 28, display: "block", marginTop: 8 }}>
                {salesReport.lowStock.length}
              </b>
              <p>
                {salesReport.lowStock.length > 0
                  ? salesReport.lowStock.map((p) => p.name).join(", ")
                  : "All products well stocked"}
              </p>
            </div>
          </div>

          <h3>Revenue by category</h3>
          {Object.keys(salesReport.byCategory).length === 0 ? (
            <p className="muted">
              Category revenue breakdown will appear once orders are paid.
            </p>
          ) : (
            <div className="adminList">
              {Object.entries(salesReport.byCategory).map(([cat, stats]) => (
                <div className="adminCard" key={cat}>
                  <b>{cat}</b> · {stats.units} unit(s) sold ·{" "}
                  <b>{money(stats.revenue)}</b>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
