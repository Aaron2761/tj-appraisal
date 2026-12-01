import { NextResponse } from "next/server";
import { getMe } from "@/lib/session";
import { currentCycle, directory, toView } from "@/lib/service";
import { list } from "@/lib/store";
import { renderForms } from "@/lib/pdf";
import type { AppraisalRec } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// All submitted forms in one PDF (HR: everyone, manager: own team). Optional ?dept=ID
async function handle(req: Request) {
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const scope = sp.get("scope") === "all" && me.role === "hr" ? "all" : "team";
  const dept = sp.get("dept");
  const [d, cycle] = await Promise.all([directory(), currentCycle()]);
  const views = (await list<AppraisalRec>("appraisals"))
    .filter((a) => a.cycle_id === cycle.id && a.status !== "draft")
    .map((a) => toView(a, d, cycle.period))
    .filter((v): v is NonNullable<typeof v> => !!v)
    .filter((v) => scope === "all" || d.staffById.get(v.staff_id)?.manager_id === me.id)
    .filter((v) => !dept || d.staffById.get(v.staff_id)?.department_id === dept)
    .sort((a, b) => a.department.localeCompare(b.department) || a.employee_name.localeCompare(b.employee_name));
  if (views.length === 0) return NextResponse.json({ error: "No submitted forms yet." }, { status: 404 });
  const buf = await renderForms(views.map((a) => ({ a, showMgr: true })));
  return new NextResponse(new Uint8Array(buf), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${cycle.name.replace(/[^\w-]+/g, "_")}_${scope === "all" ? "all_forms" : "my_team"}.pdf"`,
  } });
}

export async function GET(req: Request) {
  try { return await handle(req); }
  catch (e) {
    console.error("PDF error:", e);
    return NextResponse.json({ error: "The PDF could not be created: " + ((e as Error).message || "unknown error") }, { status: 500 });
  }
}
