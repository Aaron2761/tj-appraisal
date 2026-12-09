import { NextResponse } from "next/server";
import { get, put } from "@/lib/store";
import { staffAllowed } from "@/lib/staffAccess";
import { formGate, hasFormPassword } from "@/lib/formLock";
import { checkSelfComplete, cleanSelf } from "@/lib/workflow";
import type { AppraisalRec, Staff } from "@/lib/types";

// Public: used by staff filling in their own form (the form id is an unguessable link).
// Only allowed while the form is still in "draft".
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!(await staffAllowed())) return NextResponse.json({ error: "Your access has expired. Please enter the staff password again." }, { status: 401 });
  const a = await get<AppraisalRec>("appraisals", id);
  if (!a) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const owner = await get<Staff>("staff", a.staff_id);
  if (!owner || (await formGate(a, owner, false)) !== "ok") return NextResponse.json({ error: "This form is locked. Please enter your form password first." }, { status: 403 });
  if (a.status !== "draft") return NextResponse.json({ error: "This form has already been submitted." }, { status: 409 });
  const body = await req.json().catch(() => ({}));
  const self = cleanSelf(a, body.self);
  const now = new Date().toISOString();
  const next: AppraisalRec = { ...a, self, updated_at: now };
  if (body.action === "submit") {
    if (!(await hasFormPassword(a.staff_id))) return NextResponse.json({ error: "Please set your form password first (the \"Lock your form\" box near the bottom), then submit." }, { status: 422 });
    const bad = checkSelfComplete(a, self);
    if (bad) return NextResponse.json({ error: bad }, { status: 422 });
    const s = await get<Staff>("staff", a.staff_id);
    next.self = { ...self, signedName: s?.full_name ?? "", signedAt: now };
    next.status = "submitted"; next.submitted_at = now;
  }
  await put("appraisals", id, next);
  return NextResponse.json({ ok: true });
}
