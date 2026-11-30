import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const info: Record<string, unknown> = {
    url_set: !!url,
    url_looks_ok: /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url),
    key_kind: key.startsWith("sb_secret_") ? "secret (good)"
      : key.startsWith("sb_publishable_") ? "PUBLISHABLE (wrong key)"
      : key.startsWith("eyJ") ? "legacy key"
      : key ? "unknown format" : "MISSING",
    auth_secret_set: !!process.env.AUTH_SECRET,
    admin_password_set: !!process.env.ADMIN_PASSWORD,
  };
  if (url && key) {
    try {
      const { error, count } = await createClient(url, key, { auth: { persistSession: false } })
        .from("records").select("id", { count: "exact", head: true });
      info.database = error ? "ERROR: " + error.message : "connected, rows: " + count;
    } catch (e) {
      info.database = "ERROR: " + (e as Error).message;
    }
  }
  return NextResponse.json(info);
}