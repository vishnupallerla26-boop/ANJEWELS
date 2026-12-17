import fs from "node:fs/promises";
import path from "node:path";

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

type StoreData = {
  orders: OrderRecord[];
  coupons: CouponRecord[];
  subscribers: NewsletterSubscriber[];
  inquiries: ContactInquiry[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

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

let storeQueue: Promise<unknown> = Promise.resolve();

function runStoreSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = storeQueue.then(fn, fn);
  storeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      coupons: Array.isArray(parsed.coupons)
        ? parsed.coupons
        : [...DEFAULT_COUPONS],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
  } catch {
    const initial: StoreData = {
      orders: [],
      coupons: [...DEFAULT_COUPONS],
      subscribers: [],
      inquiries: [],
    };
    await writeStore(initial);
    return initial;
  }
}

async function writeStore(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${STORE_FILE}.tmp`;
  await fs.writeFile(temp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(temp, STORE_FILE);
}

export async function listCoupons(): Promise<CouponRecord[]> {
  const store = await readStore();
  return store.coupons;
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
  const store = await readStore();
  const coupon = store.coupons.find((c) => c.code === code);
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
  return runStoreSerialized(async () => {
    const store = await readStore();
    const code = input.code.trim().toUpperCase();
    const existingIdx = store.coupons.findIndex(
      (c) => (input.id && c.id === input.id) || c.code === code
    );

    const record: CouponRecord = {
      id: existingIdx >= 0 ? store.coupons[existingIdx].id : `c-${Date.now().toString(36)}`,
      code,
      type: input.type,
      value: Math.max(1, Math.round(input.value)),
      minOrder: Math.max(0, Math.round(input.minOrder || 0)),
      active: input.active,
      description:
        input.description.trim() ||
        (input.type === "percent"
          ? `${input.value}% off`
          : `₹${input.value} off`),
    };

    if (existingIdx >= 0) {
      store.coupons[existingIdx] = record;
    } else {
      store.coupons.unshift(record);
    }
    await writeStore(store);
    return record;
  });
}

export async function deleteCoupon(id: string): Promise<boolean> {
  return runStoreSerialized(async () => {
    const store = await readStore();
    const next = store.coupons.filter((c) => c.id !== id);
    if (next.length === store.coupons.length) return false;
    store.coupons = next;
    await writeStore(store);
    return true;
  });
}

export function calculateShipping(subtotalAfterDiscount: number): number {
  return subtotalAfterDiscount >= 1999 || subtotalAfterDiscount === 0 ? 0 : 99;
}

export async function createOrderRecord(
  input: Omit<OrderRecord, "id" | "orderNumber" | "events" | "createdAt" | "updatedAt">
): Promise<OrderRecord> {
  return runStoreSerialized(async () => {
    const store = await readStore();
    const seq = 1001 + store.orders.length;
    const now = new Date().toISOString();
    const record: OrderRecord = {
      ...input,
      id: `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      orderNumber: `ANJ-${seq}`,
      events: [
        {
          status: input.status,
          note: "Order initiated. Awaiting online payment confirmation.",
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    store.orders.unshift(record);
    await writeStore(store);
    return record;
  });
}

export async function markOrderPaid(
  orderId: string,
  paymentInfo: {
    razorpayPaymentId: string;
    razorpayOrderId?: string;
    paymentMethod?: OrderRecord["paymentMethod"];
  }
): Promise<OrderRecord | null> {
  return runStoreSerialized(async () => {
    const store = await readStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return null;
    const now = new Date().toISOString();
    order.status = "paid";
    order.razorpayPaymentId = paymentInfo.razorpayPaymentId;
    if (paymentInfo.razorpayOrderId) {
      order.razorpayOrderId = paymentInfo.razorpayOrderId;
    }
    if (paymentInfo.paymentMethod) {
      order.paymentMethod = paymentInfo.paymentMethod;
    }
    order.notificationStatus = {
      whatsappReady: true,
      emailReceiptPrepared: Boolean(order.shippingAddress.email),
    };
    order.events.push({
      status: "paid",
      note: `Online payment verified (${paymentInfo.razorpayPaymentId}).`,
      createdAt: now,
    });
    order.updatedAt = now;
    await writeStore(store);
    return order;
  });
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
  return runStoreSerialized(async () => {
    const store = await readStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return null;
    const now = new Date().toISOString();
    order.status = patch.status;
    if (patch.trackingNumber !== undefined) {
      order.trackingNumber = patch.trackingNumber.trim() || undefined;
    }
    if (patch.trackingUrl !== undefined) {
      order.trackingUrl = patch.trackingUrl.trim() || undefined;
    }
    order.events.push({
      status: patch.status,
      note:
        patch.note?.trim() ||
        `Order marked as ${patch.status.replace("_", " ")}.`,
      createdAt: now,
    });
    order.updatedAt = now;
    await writeStore(store);
    return order;
  });
}

export async function listOrders(): Promise<OrderRecord[]> {
  const store = await readStore();
  return store.orders;
}

export async function getOrderById(id: string): Promise<OrderRecord | undefined> {
  const store = await readStore();
  return store.orders.find((o) => o.id === id);
}

export async function findOrderForTracking(
  orderNumber: string,
  contact?: string
): Promise<OrderRecord | undefined> {
  const store = await readStore();
  const num = orderNumber.trim().toUpperCase();
  const found = store.orders.find((o) => o.orderNumber.toUpperCase() === num);
  if (!found) return undefined;
  if (!contact?.trim()) return found;
  const c = contact.trim().toLowerCase();
  const phoneMatch = found.shippingAddress.phone.replace(/\D/g, "").endsWith(c.replace(/\D/g, ""));
  const emailMatch = found.shippingAddress.email.toLowerCase() === c;
  return phoneMatch || emailMatch ? found : undefined;
}

export async function addSubscriber(
  email: string
): Promise<{ alreadySubscribed: boolean; subscriber: NewsletterSubscriber }> {
  return runStoreSerialized(async () => {
    const store = await readStore();
    const normalized = email.trim().toLowerCase();
    const existing = store.subscribers.find(
      (s) => s.email.toLowerCase() === normalized
    );
    if (existing) {
      return { alreadySubscribed: true, subscriber: existing };
    }
    const subscriber: NewsletterSubscriber = {
      id: `sub-${Date.now().toString(36)}`,
      email: normalized,
      subscribedAt: new Date().toISOString(),
    };
    store.subscribers.unshift(subscriber);
    await writeStore(store);
    return { alreadySubscribed: false, subscriber };
  });
}

export async function listSubscribers(): Promise<NewsletterSubscriber[]> {
  const store = await readStore();
  return store.subscribers;
}

export async function addInquiry(input: {
  name: string;
  email: string;
  phone?: string;
  message: string;
}): Promise<ContactInquiry> {
  return runStoreSerialized(async () => {
    const store = await readStore();
    const inquiry: ContactInquiry = {
      id: `inq-${Date.now().toString(36)}`,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone?.trim() || undefined,
      message: input.message.trim(),
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(inquiry);
    await writeStore(store);
    return inquiry;
  });
}

export async function listInquiries(): Promise<ContactInquiry[]> {
  const store = await readStore();
  return store.inquiries;
}
