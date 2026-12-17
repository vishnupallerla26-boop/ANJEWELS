import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class DatabaseUnavailableError extends Error {
  readonly status: number;

  constructor(message: string, status = 503) {
    super(message);
    this.name = "DatabaseUnavailableError";
    this.status = status;
  }
}

let cachedAdmin: SupabaseClient | null = null;
let cachedKeySignature = "";

export function isSupabaseAdminConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(url && key);
}

export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    throw new DatabaseUnavailableError(
      "Database configuration missing: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const sig = `${url}|${serviceKey}`;
  if (!cachedAdmin || cachedKeySignature !== sig) {
    cachedAdmin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedKeySignature = sig;
  }

  return cachedAdmin;
}
