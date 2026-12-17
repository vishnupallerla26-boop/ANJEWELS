import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json(
      { isAdmin: false, error: auth.error },
      { status: auth.status === 401 ? 401 : 200 }
    );
  }
  return NextResponse.json({ isAdmin: true, email: auth.email });
}
