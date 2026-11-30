import { NextResponse } from "next/server";
import { getStaffPassword, grantStaffAccess, samePassword } from "@/lib/staffAccess";

export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({}));
  if (!samePassword(String(password ?? "").trim(), await getStaffPassword())) {
    await new Promise((r) => setTimeout(r, 700)); // slow down guessing
    return NextResponse.json({ error: "Incorrect password. Please check with HR." }, { status: 401 });
  }
  await grantStaffAccess();
  return NextResponse.json({ ok: true });
}
