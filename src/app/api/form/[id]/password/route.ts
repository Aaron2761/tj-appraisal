import { NextResponse } from "next/server";
import { get } from "@/lib/store";
import { staffAllowed } from "@/lib/staffAccess";
import { formGate, grantUnlock, setFormPassword } from "@/lib/formLock";
import type { AppraisalRec, Staff } from "@/lib/types";

// The owner sets (or changes) the password that locks their form.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!(await staffAllowed())) return NextResponse.json({ error: "Your access has expired. Please enter the staff password again." }, { status: 401 });
  const a = await get<AppraisalRec>("appraisals", id);
  const s = a ? await get<Staff>("staff", a.staff_id) : null;
  if (!a || !s) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if ((await formGate(a, s, false)) !== "ok") return NextResponse.json({ error: "This form is locked. Please enter your form password first." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const pw = String(body.password ?? ""), again = String(body.confirm ?? "");
  if (pw.length < 6) return NextResponse.json({ error: "The password must be at least 6 characters." }, { status: 422 });
  if (pw.length > 64) return NextResponse.json({ error: "The password is too long (64 characters at most)." }, { status: 422 });
  if (pw !== again) return NextResponse.json({ error: "The two passwords are not the same." }, { status: 422 });
  await setFormPassword(a.staff_id, pw);
  await grantUnlock(a.staff_id);
  return NextResponse.json({ ok: true });
}
