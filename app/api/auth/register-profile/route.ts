import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  DatabaseUnavailableError,
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 500 }
    );
  }

  // Case 1: Session token exists (email confirmation disabled -> immediate login)
  if (token) {
    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userErr } =
      await userClient.auth.getUser(token);
    if (userErr || !userData.user) {
      return NextResponse.json({ error: "Invalid session." }, { status: 401 });
    }

    const user = userData.user;
    const fallbackName = (user.email || "").split("@")[0] || null;

    if (isSupabaseAdminConfigured()) {
      try {
        const admin = getSupabaseAdmin();
        const { error } = await admin.from("profiles").upsert(
          {
            id: user.id,
            full_name:
              (typeof body.fullName === "string" && body.fullName.trim()) ||
              fallbackName,
            role: "customer",
          },
          { onConflict: "id", ignoreDuplicates: true }
        );
        if (!error) {
          return NextResponse.json({ ok: true, role: "customer" });
        }
      } catch {
        // Fall through to authenticated client upsert
      }
    }

    const { error: rlsErr } = await userClient.from("profiles").upsert(
      {
        id: user.id,
        full_name:
          (typeof body.fullName === "string" && body.fullName.trim()) ||
          fallbackName,
        role: "customer",
      },
      { onConflict: "id", ignoreDuplicates: true }
    );

    if (rlsErr) {
      return NextResponse.json(
        { ok: false, warning: rlsErr.message },
        { status: 200 }
      );
    }

    return NextResponse.json({ ok: true, role: "customer" });
  }

  // Case 2: Email confirmation enabled (no session token yet, verify user via Admin API)
  const userId = typeof body.userId === "string" ? body.userId.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!userId || !email) {
    return NextResponse.json(
      { error: "userId and email are required." },
      { status: 400 }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: authUser, error: lookupErr } =
      await admin.auth.admin.getUserById(userId);
    if (
      lookupErr ||
      !authUser?.user ||
      (authUser.user.email || "").toLowerCase() !== email
    ) {
      return NextResponse.json({ error: "User not verified." }, { status: 403 });
    }

    const { error } = await admin.from("profiles").upsert(
      {
        id: authUser.user.id,
        full_name: email.split("@")[0] || null,
        role: "customer",
      },
      { onConflict: "id", ignoreDuplicates: true }
    );

    if (error) {
      return NextResponse.json(
        { ok: false, warning: error.message },
        { status: 200 }
      );
    }
    return NextResponse.json({ ok: true, role: "customer" });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ ok: false, warning: err.message });
    }
    return NextResponse.json({ ok: false });
  }
}
