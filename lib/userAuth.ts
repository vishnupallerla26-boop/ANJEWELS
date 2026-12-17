import { createClient } from "@supabase/supabase-js";

export type UserAuthResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; status: number; error: string };

export async function verifyCustomerRequest(
  req: Request
): Promise<UserAuthResult> {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      ok: false,
      status: 401,
      error: "Please sign in before placing an order.",
    };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return {
      ok: false,
      status: 500,
      error: "Supabase configuration is missing.",
    };
  }

  const supabase = createClient(url, anonKey);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return {
      ok: false,
      status: 401,
      error: "Session expired. Please sign in again to place your order.",
    };
  }

  return {
    ok: true,
    userId: data.user.id,
    email: data.user.email || "",
  };
}
