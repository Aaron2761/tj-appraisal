import { NextResponse } from "next/server";
import { get, put } from "@/lib/store";
import { checkPassword, getMe, hashPassword } from "@/lib/session";
import type { User } from "@/lib/types";

export async function POST(req: Request) {
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { current, next } = await req.json().catch(() => ({}));
  const u = await get<User>("users", me.id);
  if (!u || !checkPassword(String(current ?? ""), u.passHash)) return NextResponse.json({ error: "Current password is wrong." }, { status: 400 });
  if (String(next ?? "").length < 6) return NextResponse.json({ error: "New password must be at least 6 characters." }, { status: 400 });
  await put("users", u.id, { ...u, passHash: hashPassword(String(next)), tempPassword: undefined });
  return NextResponse.json({ ok: true });
}
