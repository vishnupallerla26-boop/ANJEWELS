import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

async function loadEnvLocal() {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), ".env.local"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env.local optional if env vars are already set
  }
}

async function readJsonIfExists(filePath) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function main() {
  await loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Migrate products.json
  const products = await readJsonIfExists(
    path.join(process.cwd(), "data", "products.json")
  );
  if (Array.isArray(products) && products.length > 0) {
    const rows = products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      compare_at: p.compareAt ?? null,
      image: p.image,
      images: Array.isArray(p.images) ? p.images : [p.image],
      description: p.description || "",
      stock: p.stock ?? 0,
      material: p.material || "Premium alloy",
      finish: p.finish || "Gold tone",
      occasion: p.occasion || "Festive & celebration",
      featured: Boolean(p.featured),
      tag: p.tag ?? null,
    }));

    const { error } = await supabase
      .from("store_products")
      .upsert(rows, { onConflict: "id" });
    if (error) throw new Error(`Products migration failed: ${error.message}`);
    console.log(`Migrated ${rows.length} products.`);
  }

  // 2. Migrate store.json (coupons, orders, items, events, subscribers, inquiries)
  const store = await readJsonIfExists(
    path.join(process.cwd(), "data", "store.json")
  );

  if (store) {
    if (Array.isArray(store.coupons) && store.coupons.length > 0) {
      const couponRows = store.coupons.map((c) => ({
        id: c.id,
        code: c.code,
        type: c.type,
        value: c.value,
        min_order: c.minOrder ?? 0,
        active: Boolean(c.active),
        description: c.description || "",
      }));
      const { error } = await supabase
        .from("store_coupons")
        .upsert(couponRows, { onConflict: "id" });
      if (error) throw new Error(`Coupons migration failed: ${error.message}`);
      console.log(`Migrated ${couponRows.length} coupons.`);
    }

    if (Array.isArray(store.orders) && store.orders.length > 0) {
      for (const o of store.orders) {
        const { error: oErr } = await supabase.from("store_orders").upsert(
          {
            id: o.id,
            order_number: o.orderNumber,
            user_id: o.userId ?? null,
            status: o.status,
            subtotal: o.subtotal,
            discount: o.discount ?? 0,
            shipping: o.shipping ?? 0,
            total: o.total,
            coupon_code: o.couponCode ?? null,
            payment_method: o.paymentMethod || "upi",
            razorpay_order_id: o.razorpayOrderId ?? null,
            razorpay_payment_id: o.razorpayPaymentId ?? null,
            shipping_address: o.shippingAddress,
            tracking_number: o.trackingNumber ?? null,
            tracking_url: o.trackingUrl ?? null,
            notification_status: o.notificationStatus || {
              whatsappReady: false,
              emailReceiptPrepared: false,
            },
            created_at: o.createdAt,
            updated_at: o.updatedAt || o.createdAt,
          },
          { onConflict: "id" }
        );
        if (oErr) throw new Error(`Order ${o.id} failed: ${oErr.message}`);

        const { count: existingItemsCount } = await supabase
          .from("store_order_items")
          .select("id", { count: "exact", head: true })
          .eq("order_id", o.id);

        if (!existingItemsCount && Array.isArray(o.items) && o.items.length > 0) {
          const { error: iErr } = await supabase.from("store_order_items").insert(
            o.items.map((it) => ({
              order_id: o.id,
              product_id: it.productId,
              product_name: it.productName,
              category: it.category,
              image: it.image,
              unit_price: it.unitPrice,
              quantity: it.quantity,
            }))
          );
          if (iErr) throw new Error(`Order items ${o.id} failed: ${iErr.message}`);
        }

        const { count: existingEventsCount } = await supabase
          .from("store_order_events")
          .select("id", { count: "exact", head: true })
          .eq("order_id", o.id);

        if (!existingEventsCount && Array.isArray(o.events) && o.events.length > 0) {
          const { error: eErr } = await supabase.from("store_order_events").insert(
            o.events.map((ev) => ({
              order_id: o.id,
              status: ev.status,
              note: ev.note || "",
              created_at: ev.createdAt,
            }))
          );
          if (eErr) throw new Error(`Order events ${o.id} failed: ${eErr.message}`);
        }
      }
      console.log(`Migrated ${store.orders.length} orders.`);
    }

    if (Array.isArray(store.subscribers) && store.subscribers.length > 0) {
      const { error } = await supabase.from("store_subscribers").upsert(
        store.subscribers.map((s) => ({
          id: s.id,
          email: s.email,
          subscribed_at: s.subscribedAt,
        })),
        { onConflict: "email" }
      );
      if (error) throw new Error(`Subscribers migration failed: ${error.message}`);
      console.log(`Migrated ${store.subscribers.length} subscribers.`);
    }

    if (Array.isArray(store.inquiries) && store.inquiries.length > 0) {
      const { error } = await supabase.from("store_inquiries").upsert(
        store.inquiries.map((i) => ({
          id: i.id,
          name: i.name,
          email: i.email,
          phone: i.phone ?? null,
          message: i.message,
          created_at: i.createdAt,
        })),
        { onConflict: "id" }
      );
      if (error) throw new Error(`Inquiries migration failed: ${error.message}`);
      console.log(`Migrated ${store.inquiries.length} inquiries.`);
    }
  }

  console.log("Migration complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
