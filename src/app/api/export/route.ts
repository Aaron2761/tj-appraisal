import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getMe } from "@/lib/session";
import { currentCycle, directory } from "@/lib/service";
import { list } from "@/lib/store";
import { allItems, deptPath } from "@/lib/template";
import { scoreLabel, STATUS_LABEL, type AppraisalRec } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const scope = new URL(req.url).searchParams.get("scope") === "all" && me.role === "hr" ? "all" : "team";
  const [d, cycle] = await Promise.all([directory(), currentCycle()]);
  const apps = new Map((await list<AppraisalRec>("appraisals")).filter((a) => a.cycle_id === cycle.id).map((a) => [a.staff_id, a]));
  const staff = d.staff.filter((s) => s.active && (scope === "all" || s.manager_id === me.id))
    .sort((a, b) => deptPath(a.department_id, d.depts).localeCompare(deptPath(b.department_id, d.depts)) || a.full_name.localeCompare(b.full_name));

  const wb = new ExcelJS.Workbook();
  const style = (ws: ExcelJS.Worksheet) => {
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E8C" } };
    ws.views = [{ state: "frozen", ySplit: 1 }];
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
  };
  const s1 = wb.addWorksheet("Summary");
  s1.columns = [
    { header: "Employee", key: "n", width: 26 }, { header: "Department", key: "d", width: 22 }, { header: "Job title", key: "j", width: 24 },
    { header: "Line manager", key: "m", width: 24 }, { header: "Status", key: "s", width: 24 },
    { header: "Final rating (no.)", key: "fn", width: 16 }, { header: "Final rating", key: "fl", width: 22 },
    { header: "Staff submitted", key: "es", width: 16 }, { header: "Manager reviewed", key: "ms", width: 16 }, { header: "HR confirmed", key: "hs", width: 16 },
    { header: "Achievements (Section A.1)", key: "a1", width: 60 }, { header: "Suggestions (Section A.2)", key: "a2", width: 50 },
    { header: "Employee comments", key: "ec", width: 50 }, { header: "Manager comments", key: "mc", width: 50 },
  ];
  const s2 = wb.addWorksheet("Ratings (detail)");
  s2.columns = [
    { header: "Employee", key: "n", width: 26 }, { header: "Department", key: "d", width: 22 }, { header: "Group", key: "g", width: 22 }, { header: "Item", key: "i", width: 44 },
    { header: "Staff score (no.)", key: "ss", width: 14 }, { header: "Staff score", key: "sl", width: 20 }, { header: "Manager score (no.)", key: "ms", width: 16 },
    { header: "Manager score", key: "ml", width: 20 }, { header: "Staff remarks", key: "sr", width: 40 }, { header: "Manager remarks", key: "mr", width: 40 },
  ];
  const s3 = wb.addWorksheet("Career development");
  s3.columns = [{ header: "Employee", key: "n", width: 26 }, { header: "Department", key: "d", width: 22 }, { header: "Area for development", key: "a", width: 40 },
    { header: "Training / course", key: "t", width: 40 }, { header: "Duration", key: "u", width: 18 }];

  const when = (x?: string) => (x ? new Date(x).toLocaleDateString("en-GB") : "");
  for (const s of staff) {
    const a = apps.get(s.id);
    const dept = deptPath(s.department_id, d.depts);
    const done = a && (a.status === "reviewed" || a.status === "completed");
    s1.addRow({ n: s.full_name, d: dept, j: s.job_title, m: d.user.get(s.manager_id ?? "")?.name ?? "", s: STATUS_LABEL[a?.status ?? "none"],
      fn: done ? a!.manager.final : "", fl: done ? scoreLabel(a!.manager.final) : "", es: when(a?.self.signedAt), ms: when(a?.manager.signedAt), hs: when(a?.hr.signedAt),
      a1: a?.self.achievements, a2: a?.self.suggestions, ec: a?.self.comments, mc: done ? a!.manager.comments : "" });
    if (!a || a.status === "draft") continue;
    for (const it of allItems(a.template)) {
      const ms = done ? a.manager.scores?.[it.id] : undefined;
      s2.addRow({ n: s.full_name, d: dept, g: it.group, i: it.label, ss: a.self.scores?.[it.id], sl: scoreLabel(a.self.scores?.[it.id]), ms, ml: scoreLabel(ms),
        sr: a.self.remarks?.[it.id], mr: done ? a.manager.remarks?.[it.id] : "" });
    }
    if (done) for (const c of a.manager.career ?? []) if (c.area || c.training || c.duration) s3.addRow({ n: s.full_name, d: dept, a: c.area, t: c.training, u: c.duration });
  }
  [s1, s2, s3].forEach(style);
  for (const k of ["a1", "a2", "ec", "mc"]) s1.getColumn(k).alignment = { wrapText: true, vertical: "top" };

  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": `attachment; filename="${cycle.name.replace(/[^\w-]+/g, "_")}_${scope}.xlsx"`,
  } });
}
