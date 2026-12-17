import { NextResponse } from "next/server";
import { listOrdersForUser } from "@/lib/store";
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

  try {
    const myOrders = await listOrdersForUser(userAuth.userId, userAuth.email);
    return NextResponse.json({ orders: myOrders });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to load your orders." },
      { status: 500 }
    );
  }
}
