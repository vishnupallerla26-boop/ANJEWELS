import "server-only";
import {
  DatabaseUnavailableError,
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "./supabaseAdmin";

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type OrderItem = {
  productId: string;
  productName: string;
  category: string;
  image: string;
  unitPrice: number;
  quantity: number;
};

export type ShippingAddress = {
  name: string;
  phone: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
};

export type OrderEvent = {
  status: OrderStatus;
  note: string;
  createdAt: string;
};

export type OrderRecord = {
  id: string;
  orderNumber: string;
  userId?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode?: string;
  paymentMethod: "upi" | "card" | "netbanking" | "razorpay";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  shippingAddress: ShippingAddress;
  trackingNumber?: string;
  trackingUrl?: string;
  notificationStatus: {
    whatsappReady: boolean;
    emailReceiptPrepared: boolean;
  };
  events: OrderEvent[];
  createdAt: string;
  updatedAt: string;
};

export type CouponRecord = {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  active: boolean;
  description: string;
};

export type NewsletterSubscriber = {
  id: string;
  email: string;
  subscribedAt: string;
};

export type ContactInquiry = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  createdAt: string;
};

let warnedStoreFallback = false;
function warnStoreOnce(msg: string) {
  if (!warnedStoreFallback) {
    warnedStoreFallback = true;
    console.warn(`[store] ${msg}`);
  }
}

const DEFAULT_COUPONS: CouponRecord[] = [
  {
    id: "c1",
    code: "WELCOME10",
    type: "percent",
    value: 10,
    minOrder: 0,
    active: true,
    description: "10% off on your order",
  },
  {
    id: "c2",
    code: "BRIDAL15",
    type: "percent",
    value: 15,
    minOrder: 3500,
    active: true,
    description: "15% off on orders ₹3,500+",
  },
  {
    id: "c3",
    code: "FESTIVE500",
    type: "flat",
    value: 500,
    minOrder: 3999,
    active: true,
    description: "Flat ₹500 off on orders ₹3,999+",
  },
];

type CouponRow = {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  active: boolean;
  description: string;
};

type OrderItemRow = {
  product_id: string;
  product_name: string;
  category: string;
  image: string;
  unit_price: number;
  quantity: number;
};

type OrderEventRow = {
  status: OrderStatus;
  note: string;
  created_at: string;
};

type OrderRow = {
  id: string;
  order_number: string;
  user_id: string | null;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon_code: string | null;
  payment_method: OrderRecord["paymentMethod"];
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  shipping_address: ShippingAddress;
  tracking_number: string | null;
  tracking_url: string | null;
  notification_status: {
    whatsappReady?: boolean;
    emailReceiptPrepared?: boolean;
  } | null;
  created_at: string;
  updated_at: string;
  store_order_items?: OrderItemRow[];
  store_order_events?: OrderEventRow[];
};

const ORDER_SELECT =
  "id,order_number,user_id,status,subtotal,discount,shipping,total,coupon_code,payment_method,razorpay_order_id,razorpay_payment_id,shipping_address,tracking_number,tracking_url,notification_status,created_at,updated_at,store_order_items(product_id,product_name,category,image,unit_price,quantity),store_order_events(status,note,created_at)";

function rowToCoupon(row: CouponRow): CouponRecord {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    value: row.value,
    minOrder: row.min_order,
    active: row.active,
    description: row.description,
  };
}

function rowToOrder(row: OrderRow): OrderRecord {
  const events = (row.store_order_events || [])
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((ev) => ({
      status: ev.status,
      note: ev.note,
      createdAt: ev.created_at,
    }));

  const items: OrderItem[] = (row.store_order_items || []).map((it) => ({
    productId: it.product_id,
    productName: it.product_name,
    category: it.category,
    image: it.image,
    unitPrice: it.unit_price,
    quantity: it.quantity,
  }));

  return {
    id: row.id,
    orderNumber: row.order_number,
    ...(row.user_id ? { userId: row.user_id } : {}),
    status: row.status,
    items,
    subtotal: row.subtotal,
    discount: row.discount,
    shipping: row.shipping,
    total: row.total,
    ...(row.coupon_code ? { couponCode: row.coupon_code } : {}),
    paymentMethod: row.payment_method,
    ...(row.razorpay_order_id ? { razorpayOrderId: row.razorpay_order_id } : {}),
    ...(row.razorpay_payment_id
      ? { razorpayPaymentId: row.razorpay_payment_id }
      : {}),
    shippingAddress: row.shipping_address,
    ...(row.tracking_number ? { trackingNumber: row.tracking_number } : {}),
    ...(row.tracking_url ? { trackingUrl: row.tracking_url } : {}),
    notificationStatus: {
      whatsappReady: Boolean(row.notification_status?.whatsappReady),
      emailReceiptPrepared: Boolean(
        row.notification_status?.emailReceiptPrepared
      ),
    },
    events,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listCoupons(): Promise<CouponRecord[]> {
  if (!isSupabaseAdminConfigured()) {
    return [...DEFAULT_COUPONS];
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("store_coupons")
      .select("id,code,type,value,min_order,active,description")
      .order("created_at", { ascending: true });

    if (error) {
      warnStoreOnce(`Supabase coupons read unavailable (${error.message}); using default coupons.`);
      return [...DEFAULT_COUPONS];
    }

    if (!data || data.length === 0) {
      return [...DEFAULT_COUPONS];
    }

    return (data as CouponRow[]).map(rowToCoupon);
  } catch (err) {
    warnStoreOnce(
      `Supabase coupons read unavailable (${err instanceof Error ? err.message : "error"}); using default coupons.`
    );
    return [...DEFAULT_COUPONS];
  }
}

export async function validateCoupon(
  rawCode: string,
  subtotal: number
): Promise<
  | { valid: true; discount: number; coupon: CouponRecord }
  | { valid: false; error: string }
> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, error: "Enter a coupon code." };
  }

  let coupon: CouponRecord | undefined;
  if (!isSupabaseAdminConfigured()) {
    coupon = DEFAULT_COUPONS.find((c) => c.code === code);
  } else {
    try {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from("store_coupons")
        .select("id,code,type,value,min_order,active,description")
        .eq("code", code)
        .maybeSingle();

      if (error) {
        warnStoreOnce(
          `Supabase coupon validation unavailable (${error.message}); using default coupons.`
        );
        coupon = DEFAULT_COUPONS.find((c) => c.code === code);
      } else if (data) {
        coupon = rowToCoupon(data as CouponRow);
      }
    } catch (err) {
      warnStoreOnce(
        `Supabase coupon validation unavailable (${err instanceof Error ? err.message : "error"}); using default coupons.`
      );
      coupon = DEFAULT_COUPONS.find((c) => c.code === code);
    }
  }

  if (!coupon || !coupon.active) {
    return { valid: false, error: "Invalid or inactive coupon code." };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      error: `Minimum order of ₹${coupon.minOrder.toLocaleString("en-IN")} required for ${coupon.code}.`,
    };
  }
  const discount =
    coupon.type === "percent"
      ? Math.min(subtotal, Math.round((subtotal * coupon.value) / 100))
      : Math.min(subtotal, Math.round(coupon.value));

  return { valid: true, discount, coupon };
}

export async function upsertCoupon(
  input: Omit<CouponRecord, "id"> & { id?: string }
): Promise<CouponRecord> {
  const supabase = getSupabaseAdmin();
  const code = input.code.trim().toUpperCase();

  let existingId = input.id;
  if (!existingId) {
    const { data: byCode } = await supabase
      .from("store_coupons")
      .select("id")
      .eq("code", code)
      .maybeSingle();
    if (byCode?.id) existingId = byCode.id;
  }

  const record: CouponRow = {
    id: existingId || `c-${Date.now().toString(36)}`,
    code,
    type: input.type,
    value: Math.max(1, Math.round(input.value)),
    min_order: Math.max(0, Math.round(input.minOrder || 0)),
    active: input.active,
    description:
      input.description.trim() ||
      (input.type === "percent"
        ? `${input.value}% off`
        : `₹${input.value} off`),
  };

  const { data, error } = await supabase
    .from("store_coupons")
    .upsert(record, { onConflict: "id" })
    .select("id,code,type,value,min_order,active,description")
    .single();

  if (error || !data) {
    throw new DatabaseUnavailableError(
      `Failed to save coupon: ${error?.message || "unknown error"}`
    );
  }
  return rowToCoupon(data as CouponRow);
}

export async function deleteCoupon(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("store_coupons")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to delete coupon: ${error.message}`
    );
  }
  return Boolean(data && data.length > 0);
}

export function calculateShipping(subtotalAfterDiscount: number): number {
  return subtotalAfterDiscount >= 1999 || subtotalAfterDiscount === 0 ? 0 : 99;
}

export async function createOrderRecord(
  input: Omit<
    OrderRecord,
    "id" | "orderNumber" | "events" | "createdAt" | "updatedAt"
  >
): Promise<OrderRecord> {
  const supabase = getSupabaseAdmin();

  let orderNumber = `ANJ-${Date.now().toString(36).toUpperCase()}`;
  const { data: seqNum, error: seqErr } = await supabase.rpc(
    "next_anj_order_number"
  );
  if (!seqErr && typeof seqNum === "string" && seqNum) {
    orderNumber = seqNum;
  }

  const now = new Date().toISOString();
  const id = `ord-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  const { error: orderErr } = await supabase.from("store_orders").insert({
    id,
    order_number: orderNumber,
    user_id: input.userId ?? null,
    status: input.status,
    subtotal: input.subtotal,
    discount: input.discount,
    shipping: input.shipping,
    total: input.total,
    coupon_code: input.couponCode ?? null,
    payment_method: input.paymentMethod,
    razorpay_order_id: input.razorpayOrderId ?? null,
    razorpay_payment_id: input.razorpayPaymentId ?? null,
    shipping_address: input.shippingAddress,
    tracking_number: input.trackingNumber ?? null,
    tracking_url: input.trackingUrl ?? null,
    notification_status: input.notificationStatus,
    created_at: now,
    updated_at: now,
  });

  if (orderErr) {
    throw new DatabaseUnavailableError(
      `Failed to create order: ${orderErr.message}`
    );
  }

  const itemRows = input.items.map((it) => ({
    order_id: id,
    product_id: it.productId,
    product_name: it.productName,
    category: it.category,
    image: it.image,
    unit_price: it.unitPrice,
    quantity: it.quantity,
  }));

  const { error: itemsErr } = await supabase
    .from("store_order_items")
    .insert(itemRows);

  const { error: eventErr } = await supabase.from("store_order_events").insert({
    order_id: id,
    status: input.status,
    note: "Order initiated. Awaiting online payment confirmation.",
    created_at: now,
  });

  if (itemsErr || eventErr) {
    await supabase.from("store_orders").delete().eq("id", id);
    throw new DatabaseUnavailableError(
      `Failed to save order details: ${itemsErr?.message || eventErr?.message}`
    );
  }

  const hydrated = await getOrderById(id);
  if (!hydrated) {
    throw new DatabaseUnavailableError("Order created but could not be read back.");
  }
  return hydrated;
}

export async function markOrderPaid(
  orderId: string,
  paymentInfo: {
    razorpayPaymentId: string;
    razorpayOrderId?: string;
    paymentMethod?: OrderRecord["paymentMethod"];
  }
): Promise<OrderRecord | null> {
  const supabase = getSupabaseAdmin();
  const existing = await getOrderById(orderId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const notificationStatus = {
    whatsappReady: true,
    emailReceiptPrepared: Boolean(existing.shippingAddress.email),
  };

  const { error: updErr } = await supabase
    .from("store_orders")
    .update({
      status: "paid",
      razorpay_payment_id: paymentInfo.razorpayPaymentId,
      ...(paymentInfo.razorpayOrderId
        ? { razorpay_order_id: paymentInfo.razorpayOrderId }
        : {}),
      ...(paymentInfo.paymentMethod
        ? { payment_method: paymentInfo.paymentMethod }
        : {}),
      notification_status: notificationStatus,
      updated_at: now,
    })
    .eq("id", orderId);

  if (updErr) {
    throw new DatabaseUnavailableError(
      `Failed to confirm payment: ${updErr.message}`
    );
  }

  const { error: evErr } = await supabase.from("store_order_events").insert({
    order_id: orderId,
    status: "paid",
    note: `Online payment verified (${paymentInfo.razorpayPaymentId}).`,
    created_at: now,
  });

  if (evErr) {
    throw new DatabaseUnavailableError(
      `Payment recorded but event log failed: ${evErr.message}`
    );
  }

  return (await getOrderById(orderId)) ?? null;
}

export async function updateOrderStatus(
  orderId: string,
  patch: {
    status: OrderStatus;
    note?: string;
    trackingNumber?: string;
    trackingUrl?: string;
  }
): Promise<OrderRecord | null> {
  const supabase = getSupabaseAdmin();
  const existing = await getOrderById(orderId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const updateFields: Record<string, unknown> = {
    status: patch.status,
    updated_at: now,
  };
  if (patch.trackingNumber !== undefined) {
    updateFields.tracking_number = patch.trackingNumber.trim() || null;
  }
  if (patch.trackingUrl !== undefined) {
    updateFields.tracking_url = patch.trackingUrl.trim() || null;
  }

  const { error: updErr } = await supabase
    .from("store_orders")
    .update(updateFields)
    .eq("id", orderId);

  if (updErr) {
    throw new DatabaseUnavailableError(
      `Failed to update order status: ${updErr.message}`
    );
  }

  const { error: evErr } = await supabase.from("store_order_events").insert({
    order_id: orderId,
    status: patch.status,
    note:
      patch.note?.trim() ||
      `Order marked as ${patch.status.replace("_", " ")}.`,
    created_at: now,
  });

  if (evErr) {
    throw new DatabaseUnavailableError(
      `Failed to append order event: ${evErr.message}`
    );
  }

  return (await getOrderById(orderId)) ?? null;
}

export async function listOrders(): Promise<OrderRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("store_orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to load orders: ${error.message}`
    );
  }
  return ((data || []) as OrderRow[]).map(rowToOrder);
}

export async function listOrdersForUser(
  userId: string,
  email?: string
): Promise<OrderRecord[]> {
  const supabase = getSupabaseAdmin();
  const normalizedEmail = (email || "").trim().toLowerCase();

  let query = supabase
    .from("store_orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false });

  if (normalizedEmail) {
    query = query.or(
      `user_id.eq.${userId},shipping_address->>email.ilike.${normalizedEmail}`
    );
  } else {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;
  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to load your orders: ${error.message}`
    );
  }
  return ((data || []) as OrderRow[]).map(rowToOrder);
}

export async function getOrderById(
  id: string
): Promise<OrderRecord | undefined> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("store_orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to load order: ${error.message}`
    );
  }
  return data ? rowToOrder(data as OrderRow) : undefined;
}

export async function findOrderForTracking(
  orderNumber: string,
  contact?: string
): Promise<OrderRecord | undefined> {
  const supabase = getSupabaseAdmin();
  const num = orderNumber.trim().toUpperCase();
  const { data, error } = await supabase
    .from("store_orders")
    .select(ORDER_SELECT)
    .ilike("order_number", num)
    .maybeSingle();

  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to look up order: ${error.message}`
    );
  }
  if (!data) return undefined;

  const found = rowToOrder(data as OrderRow);
  if (!contact?.trim()) return found;
  const c = contact.trim().toLowerCase();
  const phoneMatch = found.shippingAddress.phone
    .replace(/\D/g, "")
    .endsWith(c.replace(/\D/g, ""));
  const emailMatch = found.shippingAddress.email.toLowerCase() === c;
  return phoneMatch || emailMatch ? found : undefined;
}

export async function addSubscriber(
  email: string
): Promise<{ alreadySubscribed: boolean; subscriber: NewsletterSubscriber }> {
  const supabase = getSupabaseAdmin();
  const normalized = email.trim().toLowerCase();

  const { data: existing, error: findErr } = await supabase
    .from("store_subscribers")
    .select("id,email,subscribed_at")
    .eq("email", normalized)
    .maybeSingle();

  if (findErr) {
    throw new DatabaseUnavailableError(
      `Failed to check subscription: ${findErr.message}`
    );
  }

  if (existing) {
    return {
      alreadySubscribed: true,
      subscriber: {
        id: existing.id,
        email: existing.email,
        subscribedAt: existing.subscribed_at,
      },
    };
  }

  const now = new Date().toISOString();
  const id = `sub-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 5)}`;

  const { data: inserted, error: insErr } = await supabase
    .from("store_subscribers")
    .insert({ id, email: normalized, subscribed_at: now })
    .select("id,email,subscribed_at")
    .single();

  if (insErr) {
    if (insErr.code === "23505") {
      return {
        alreadySubscribed: true,
        subscriber: { id, email: normalized, subscribedAt: now },
      };
    }
    throw new DatabaseUnavailableError(
      `Failed to subscribe: ${insErr.message}`
    );
  }

  return {
    alreadySubscribed: false,
    subscriber: {
      id: inserted.id,
      email: inserted.email,
      subscribedAt: inserted.subscribed_at,
    },
  };
}

export async function listSubscribers(): Promise<NewsletterSubscriber[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("store_subscribers")
    .select("id,email,subscribed_at")
    .order("subscribed_at", { ascending: false });

  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to load subscribers: ${error.message}`
    );
  }

  return (data || []).map((row) => ({
    id: row.id,
    email: row.email,
    subscribedAt: row.subscribed_at,
  }));
}

export async function addInquiry(input: {
  name: string;
  email: string;
  phone?: string;
  message: string;
}): Promise<ContactInquiry> {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();
  const id = `inq-${Date.now().toString(36)}`;

  const { data, error } = await supabase
    .from("store_inquiries")
    .insert({
      id,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone?.trim() || null,
      message: input.message.trim(),
      created_at: now,
    })
    .select("id,name,email,phone,message,created_at")
    .single();

  if (error || !data) {
    throw new DatabaseUnavailableError(
      `Failed to save inquiry: ${error?.message || "unknown error"}`
    );
  }

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    ...(data.phone ? { phone: data.phone } : {}),
    message: data.message,
    createdAt: data.created_at,
  };
}

export async function listInquiries(): Promise<ContactInquiry[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("store_inquiries")
    .select("id,name,email,phone,message,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to load inquiries: ${error.message}`
    );
  }

  return (data || []).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    ...(row.phone ? { phone: row.phone } : {}),
    message: row.message,
    createdAt: row.created_at,
  }));
}
