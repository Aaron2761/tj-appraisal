import { NextResponse } from "next/server";
import { list } from "@/lib/store";
import { checkPassword, ensureSeed, startSession } from "@/lib/session";
import type { User } from "@/lib/types";

export async function POST(req: Request) {
  await ensureSeed();
  const { username, password } = await req.json().catch(() => ({}));
  const u = (await list<User>("users")).find((x) => x.username === String(username ?? "").trim().toLowerCase());
  if (!u || !u.active || !checkPassword(String(password ?? ""), u.passHash))
    return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
  await startSession(u.id);
  return NextResponse.json({ ok: true });
}
