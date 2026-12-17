import { NextResponse } from "next/server";
import { findOrderForTracking } from "@/lib/store";
import { DatabaseUnavailableError } from "@/lib/supabaseAdmin";
import { verifyCustomerRequest } from "@/lib/userAuth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const userAuth = await verifyCustomerRequest(req);
  if (!userAuth.ok) {
    return NextResponse.json(
      { error: userAuth.error },
      { status: userAuth.status }
    );
  }

  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber") || "";
  const contact = searchParams.get("contact") || "";

  if (!orderNumber.trim()) {
    return NextResponse.json(
      { error: "Order number is required." },
      { status: 400 }
    );
  }

  try {
    const order = await findOrderForTracking(orderNumber, contact || undefined);
    const userEmail = userAuth.email.toLowerCase();
    const ownsOrder =
      order &&
      (order.userId === userAuth.userId ||
        (userEmail && order.shippingAddress.email.toLowerCase() === userEmail));

    if (!order || !ownsOrder) {
      return NextResponse.json(
        { error: "No matching order found for your account." },
        { status: 404 }
      );
    }

    return NextResponse.json({ order });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to look up order." },
      { status: 500 }
    );
  }
}
