import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

export type AdminAuthResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; status: number; error: string };

function getConfiguredAdminEmails(): string[] {
  let raw = process.env.ADMIN_EMAILS || "";
  if (!raw) {
    try {
      const envPath = path.join(process.cwd(), ".env.local");
      const content = fs.readFileSync(envPath, "utf8");
      for (const line of content.split(/\r?\n/)) {
        if (line.startsWith("ADMIN_EMAILS=")) {
          raw = line.slice("ADMIN_EMAILS=".length);
          break;
        }
      }
    } catch {
      // Ignore missing .env.local
    }
  }
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function verifyAdminRequest(
  req: Request
): Promise<AdminAuthResult> {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return { ok: false, status: 401, error: "Sign in required." };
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

  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return {
      ok: false,
      status: 401,
      error: "Invalid or expired session. Please sign in again.",
    };
  }

  const email = (data.user.email || "").toLowerCase();
  const allowedEmails = getConfiguredAdminEmails();
  const isEnvAdmin = Boolean(email && allowedEmails.includes(email));
  const isAppMetaAdmin = data.user.app_metadata?.role === "admin";

  let isProfileAdmin = false;
  if (!isEnvAdmin && !isAppMetaAdmin) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();
    isProfileAdmin = profile?.role === "admin";
  }

  if (!isEnvAdmin && !isAppMetaAdmin && !isProfileAdmin) {
    return {
      ok: false,
      status: 403,
      error:
        "Admin access only. Your account does not have administrator permissions.",
    };
  }

  return { ok: true, userId: data.user.id, email: data.user.email || "" };
}
