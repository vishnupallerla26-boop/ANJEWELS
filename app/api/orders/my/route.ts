import { NextResponse } from "next/server";
import { listOrders } from "@/lib/store";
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

  const all = await listOrders();
  const userEmail = userAuth.email.toLowerCase();
  const myOrders = all.filter(
    (o) =>
      o.userId === userAuth.userId ||
      (userEmail && o.shippingAddress.email.toLowerCase() === userEmail)
  );

  return NextResponse.json({ orders: myOrders });
}
