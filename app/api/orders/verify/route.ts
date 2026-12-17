import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { deductCatalogStock } from "@/lib/catalog";
import { getOrderById, markOrderPaid } from "@/lib/store";
import { DatabaseUnavailableError } from "@/lib/supabaseAdmin";
import { verifyCustomerRequest } from "@/lib/userAuth";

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

  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  const razorpayOrderId =
    typeof body.razorpay_order_id === "string" ? body.razorpay_order_id : "";
  const razorpayPaymentId =
    typeof body.razorpay_payment_id === "string"
      ? body.razorpay_payment_id
      : "";
  const razorpaySignature =
    typeof body.razorpay_signature === "string" ? body.razorpay_signature : "";

  if (!orderId) {
    return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
  }

  try {
    const existing = await getOrderById(orderId);
    if (!existing) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (existing.userId && existing.userId !== userAuth.userId) {
      return NextResponse.json(
        { error: "You are not authorized to verify this order." },
        { status: 403 }
      );
    }

    if (existing.status === "paid") {
      return NextResponse.json({ ok: true, order: existing });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
    if (keySecret && existing.paymentMethod === "razorpay") {
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return NextResponse.json(
          { error: "Incomplete Razorpay payment verification payload." },
          { status: 400 }
        );
      }
      const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expected !== razorpaySignature) {
        return NextResponse.json(
          { error: "Payment signature verification failed." },
          { status: 400 }
        );
      }
    }

    const stockCheck = await deductCatalogStock(
      existing.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }))
    );
    if (!stockCheck.ok) {
      return NextResponse.json({ error: stockCheck.error }, { status: 409 });
    }

    const finalPaymentId =
      razorpayPaymentId || `pay_anj_${Date.now().toString(36)}`;
    const paymentMethod =
      body.paymentMethod === "card" ||
      body.paymentMethod === "netbanking" ||
      body.paymentMethod === "upi" ||
      body.paymentMethod === "razorpay"
        ? body.paymentMethod
        : existing.paymentMethod;

    const updated = await markOrderPaid(orderId, {
      razorpayPaymentId: finalPaymentId,
      razorpayOrderId: razorpayOrderId || existing.razorpayOrderId,
      paymentMethod,
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/category/[slug]", "page");
    revalidatePath("/product/[id]", "page");

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
