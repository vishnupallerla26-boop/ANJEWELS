import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/adminAuth";
import { deleteCoupon, listCoupons, upsertCoupon } from "@/lib/store";
import { DatabaseUnavailableError } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  const coupons = await listCoupons();
  return NextResponse.json({ coupons });
}

export async function POST(req: Request) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const type = body.type === "flat" ? "flat" : "percent";
  const value = Number(body.value);
  const minOrder = Number(body.minOrder || 0);
  const active = body.active !== false;
  const description = typeof body.description === "string" ? body.description : "";

  if (!code) {
    return NextResponse.json({ error: "Coupon code is required." }, { status: 400 });
  }
  if (!Number.isFinite(value) || value <= 0) {
    return NextResponse.json({ error: "Coupon value must be positive." }, { status: 400 });
  }
  if (type === "percent" && value > 100) {
    return NextResponse.json(
      { error: "Percentage discount cannot exceed 100%." },
      { status: 400 }
    );
  }

  try {
    const coupon = await upsertCoupon({
      id: typeof body.id === "string" ? body.id : undefined,
      code,
      type,
      value,
      minOrder: Number.isFinite(minOrder) && minOrder >= 0 ? minOrder : 0,
      active,
      description,
    });

    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to save coupon." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Coupon id required." }, { status: 400 });
  }
  try {
    const ok = await deleteCoupon(id);
    if (!ok) {
      return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to delete coupon." },
      { status: 500 }
    );
  }
}
