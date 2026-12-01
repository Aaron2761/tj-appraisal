import { NextResponse } from "next/server";
import { get, put } from "@/lib/store";
import { getMe } from "@/lib/session";
import { getView } from "@/lib/service";
import { reviewAccess } from "@/lib/access";
import { checkManagerComplete, cleanManager, cleanSig } from "@/lib/workflow";
import type { AppraisalRec } from "@/lib/types";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const v = await getView(id);
  if (!v) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const acc = reviewAccess(v.a, v.staff, me);
  if (!acc.canView) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const rec = await get<AppraisalRec>("appraisals", id);
  if (!rec) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const action: string = body.action || "save";
  const now = new Date().toISOString();
  const next: AppraisalRec = { ...rec, updated_at: now };
  if (acc.canEditMgr && body.manager) next.manager = cleanManager(rec, body.manager);

  const fail = (m: string, s = 422) => NextResponse.json({ error: m }, { status: s });
  if (action === "save") {
    if (!acc.canEditMgr) return fail("This form is locked for you right now.", 409);
  } else if (action === "complete_review") {
    if (!acc.canEditMgr) return fail("You can't complete this review right now.");
    const bad = checkManagerComplete(rec, next.manager); if (bad) return fail(bad);
    next.manager = { ...next.manager, signedName: me.name, signedAt: now }; next.status = "reviewed"; next.reviewed_at = now;
  } else if (action === "hr_sign") {
    if (!(acc.isHr && rec.status === "reviewed")) return fail("Not ready for HR confirmation.");
    const hrSig = cleanSig(body.hr?.signature);
    if (!hrSig) return fail("Please sign in the HR signature box (draw it, or upload / paste a picture of your signature).");
    next.hr = { signedName: me.name, signedAt: now, signature: hrSig }; next.status = "completed"; next.completed_at = now;
  } else if (action === "return") {
    if (rec.status === "submitted") { next.status = "draft"; next.self = { ...rec.self, signedName: undefined, signedAt: undefined, signature: undefined }; next.submitted_at = null; }
    else if (rec.status === "reviewed" && acc.isHr) { next.status = "submitted"; next.manager = { ...rec.manager, signedName: undefined, signedAt: undefined, signature: undefined }; next.reviewed_at = null; }
    else return fail("Nothing to return.");
  } else if (action === "reopen") {
    if (!(acc.isHr && rec.status === "completed")) return fail("Not allowed.");
    next.status = "reviewed"; next.hr = {}; next.completed_at = null;
  } else return fail("Unknown action.");

  await put("appraisals", id, next);
  return NextResponse.json({ ok: true });
}
