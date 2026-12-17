import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/adminAuth";
import { updateOrderStatus, type OrderStatus } from "@/lib/store";

const ALLOWED_STATUSES: OrderStatus[] = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const status = body.status as OrderStatus;
  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  const updated = await updateOrderStatus(id, {
    status,
    note: typeof body.note === "string" ? body.note : undefined,
    trackingNumber:
      typeof body.trackingNumber === "string" ? body.trackingNumber : undefined,
    trackingUrl:
      typeof body.trackingUrl === "string" ? body.trackingUrl : undefined,
  });

  if (!updated) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order: updated });
}
