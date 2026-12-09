import { NextResponse } from "next/server";
import { getMe } from "@/lib/session";
import { getView } from "@/lib/service";
import { reviewAccess } from "@/lib/access";
import { hasStaffAccess } from "@/lib/staffAccess";
import { formGate } from "@/lib/formLock";
import { renderForms, safeName } from "@/lib/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// One form as a PDF. Staff (no login) get only their own answers;
// a signed-in manager/HR person with access also gets the manager part.
async function handle(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const v = await getView(id);
  if (!v) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const me = await getMe();
  const full = !!me && reviewAccess(v.a, v.staff, me).canView;
  if (!full && !(await hasStaffAccess())) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  if (!full && (await formGate(v.a, v.staff, false)) !== "ok") return NextResponse.json({ error: "This form is locked. Open it and enter your form password first." }, { status: 403 });
  // Staff only get their own answers until HR has completed the review; after that they get the whole completed form
  // (the manager's scores, comments, development plan and both signatures).
  const showAll = full || v.a.status === "completed";
  const a = showAll ? v.a : { ...v.a, manager: {}, hr: {} };
  const buf = await renderForms([{ a, showMgr: showAll }]);
  const dl = new URL(req.url).searchParams.get("download") === "1";
  return new NextResponse(new Uint8Array(buf), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": `${dl ? "attachment" : "inline"}; filename="${safeName(v.a.employee_name)}_appraisal.pdf"`,
  } });
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { return await handle(req, ctx); }
  catch (e) {
    console.error("PDF error:", e);
    return NextResponse.json({ error: "The PDF could not be created: " + ((e as Error).message || "unknown error") }, { status: 500 });
  }
}
