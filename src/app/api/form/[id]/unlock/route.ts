import { NextResponse } from "next/server";
import { get } from "@/lib/store";
import { staffAllowed } from "@/lib/staffAccess";
import { tryUnlock } from "@/lib/formLock";
import type { AppraisalRec } from "@/lib/types";

// Staff type their personal form password to open their own form.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!(await staffAllowed())) return NextResponse.json({ error: "Your access has expired. Please enter the staff password again." }, { status: 401 });
  const a = await get<AppraisalRec>("appraisals", id);
  if (!a) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const r = await tryUnlock(a.staff_id, String(body.password ?? ""));
  if (r === "ok") return NextResponse.json({ ok: true });
  if (r === "wait") return NextResponse.json({ error: "Too many wrong tries. Please wait 15 minutes, or ask HR to reset your form password." }, { status: 429 });
  if (r === "none") return NextResponse.json({ error: "No password has been set for this form. Please ask HR." }, { status: 409 });
  return NextResponse.json({ error: "Wrong password. Please try again." }, { status: 401 });
}
