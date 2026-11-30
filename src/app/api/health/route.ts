import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/** Open /api/health on your site to see exactly what is wrong with the database connection. */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const out: Record<string, unknown> = {
    NEXT_PUBLIC_SUPABASE_URL: url ? "set" : "MISSING",
    SUPABASE_SERVICE_ROLE_KEY: key ? "set" : "MISSING",
    AUTH_SECRET: process.env.AUTH_SECRET ? "set" : "missing (recommended)",
  };
  if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url))
    out.url_problem = "URL should look like https://xxxxxxxx.supabase.co (no /rest/v1, no extra text)";
  if (!url || !key) return NextResponse.json({ ok: false, ...out }, { status: 500 });
  try {
    const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await sb.from("records").select("id").limit(1);
    if (error) return NextResponse.json({ ok: false, ...out, database: error.message, hint: /relation|records|schema cache/i.test(error.message) ? "The 'records' table does not exist. Run supabase/schema.sql in Supabase > SQL Editor." : /invalid api key|jwt/i.test(error.message) ? "Wrong key. Use the service_role key (Project Settings > API), not the anon key." : undefined }, { status: 500 });
    return NextResponse.json({ ok: true, ...out, database: "connected" });
  } catch (e) {
    return NextResponse.json({ ok: false, ...out, database: String((e as Error).message) }, { status: 500 });
  }
}
