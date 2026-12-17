import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/adminAuth";
import { verifyCustomerRequest } from "@/lib/userAuth";
import { getCatalogProducts } from "@/lib/catalog";
import { DatabaseUnavailableError } from "@/lib/supabaseAdmin";
import {
  calculateShipping,
  createOrderRecord,
  listInquiries,
  listOrders,
  listSubscribers,
  validateCoupon,
  type OrderItem,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [orders, subscribers, inquiries] = await Promise.all([
      listOrders(),
      listSubscribers(),
      listInquiries(),
    ]);
    return NextResponse.json({ orders, subscribers, inquiries });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to load admin orders." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const userAuth = await verifyCustomerRequest(req);
  if (!userAuth.ok) {
    return NextResponse.json(
      { error: userAuth.error },
      { status: userAuth.status }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
  }

  const shipping = (body.shippingAddress || {}) as Record<string, unknown>;
  const name = typeof shipping.name === "string" ? shipping.name.trim() : "";
  const phone = typeof shipping.phone === "string" ? shipping.phone.trim() : "";
  const email = typeof shipping.email === "string" ? shipping.email.trim() : "";
  const line1 = typeof shipping.line1 === "string" ? shipping.line1.trim() : "";
  const line2 = typeof shipping.line2 === "string" ? shipping.line2.trim() : "";
  const city = typeof shipping.city === "string" ? shipping.city.trim() : "";
  const state = typeof shipping.state === "string" ? shipping.state.trim() : "";
  const pincode =
    typeof shipping.pincode === "string" ? shipping.pincode.trim() : "";

  if (!name || !phone || !email || !line1 || !city || !state || !pincode) {
    return NextResponse.json(
      { error: "Please fill all required shipping fields." },
      { status: 400 }
    );
  }
  if (!/^\d{6}$/.test(pincode)) {
    return NextResponse.json(
      { error: "Please enter a valid 6-digit PIN code." },
      { status: 400 }
    );
  }

  const paymentMethod =
    body.paymentMethod === "card" || body.paymentMethod === "netbanking"
      ? body.paymentMethod
      : "upi";

  const catalog = await getCatalogProducts();
  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const item = raw as Record<string, unknown>;
    const productId = typeof item.productId === "string" ? item.productId : "";
    const quantity = Math.max(1, Math.round(Number(item.quantity || 1)));
    const product = catalog.find((p) => p.id === productId);
    if (!product) {
      return NextResponse.json(
        { error: "One of the items in your bag was not found." },
        { status: 400 }
      );
    }
    if (product.stock < quantity) {
      return NextResponse.json(
        {
          error: `Only ${product.stock} unit(s) available for ${product.name}.`,
        },
        { status: 400 }
      );
    }
    subtotal += product.price * quantity;
    orderItems.push({
      productId: product.id,
      productName: product.name,
      category: product.category,
      image: product.image,
      unitPrice: product.price,
      quantity,
    });
  }

  let discount = 0;
  let appliedCoupon: string | undefined;
  const rawCoupon =
    typeof body.couponCode === "string" ? body.couponCode.trim() : "";
  if (rawCoupon) {
    const check = await validateCoupon(rawCoupon, subtotal);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    discount = check.discount;
    appliedCoupon = check.coupon.code;
  }

  const shippingFee = calculateShipping(Math.max(0, subtotal - discount));
  const total = Math.max(0, subtotal - discount + shippingFee);

  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  let razorpayEnabled = false;
  let razorpayOrderId = `order_anj_${Date.now().toString(36)}`;

  if (keyId && keySecret) {
    try {
      const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const created = await rzp.orders.create({
        amount: total * 100,
        currency: "INR",
        receipt: `rcpt_${Date.now().toString(36)}`,
      });
      razorpayOrderId = created.id;
      razorpayEnabled = true;
    } catch {
      return NextResponse.json(
        { error: "Unable to initialize Razorpay order. Check Razorpay keys." },
        { status: 502 }
      );
    }
  }

  try {
    const order = await createOrderRecord({
      userId: userAuth.userId,
      status: "pending_payment",
      items: orderItems,
      subtotal,
      discount,
      shipping: shippingFee,
      total,
      couponCode: appliedCoupon,
      paymentMethod: razorpayEnabled ? "razorpay" : paymentMethod,
      razorpayOrderId,
      shippingAddress: {
        name,
        phone,
        email,
        line1,
        line2: line2 || undefined,
        city,
        state,
        pincode,
      },
      notificationStatus: {
        whatsappReady: false,
        emailReceiptPrepared: false,
      },
    });

    return NextResponse.json(
      {
        order,
        razorpay: {
          enabled: razorpayEnabled,
          keyId: razorpayEnabled ? keyId : undefined,
          orderId: razorpayOrderId,
          amount: total * 100,
          currency: "INR",
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to create order." },
      { status: 500 }
    );
  }
}
