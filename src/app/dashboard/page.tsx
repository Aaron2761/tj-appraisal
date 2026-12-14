import Link from "next/link";
import { redirect } from "next/navigation";
import { getMe } from "@/lib/session";
import { currentCycle, directory } from "@/lib/service";
import { list } from "@/lib/store";
import { deptPath } from "@/lib/template";
import { STATUS_LABEL, scoreLabel, type AppraisalRec, type Status } from "@/lib/types";
import { IconDownload } from "@/components/Icons";

export const dynamic = "force-dynamic";
type SP = { dept?: string; status?: string; mgr?: string };
const tone: Record<string, string> = { none: "bg-stone-100 text-stone-600", draft: "bg-stone-200 text-stone-900", submitted: "bg-sky-100 text-sky-900", reviewed: "bg-indigo-100 text-indigo-900", completed: "bg-emerald-100 text-emerald-800" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await getMe();
  if (!me) redirect("/login");
  const sp = await searchParams;
  const [d, cycle] = await Promise.all([directory(), currentCycle()]);
  const apps = new Map((await list<AppraisalRec>("appraisals")).filter((a) => a.cycle_id === cycle.id).map((a) => [a.staff_id, a]));
  const isHr = me.role === "hr";

  const all = d.staff.filter((s) => s.active && (isHr || s.manager_id === me.id)).map((s) => {
    const a = apps.get(s.id);
    return { s, a, status: (a?.status ?? "none") as Status | "none", dept: deptPath(s.department_id, d.depts) || "—", mgr: (s.manager_id && d.user.get(s.manager_id)?.name) || "No manager" };
  });
  const count = (...st: string[]) => all.filter((r) => st.includes(r.status)).length;
  let rows = all;
  if (sp.dept) rows = rows.filter((r) => r.s.department_id === sp.dept);
  if (sp.mgr) rows = rows.filter((r) => (sp.mgr === "none" ? !r.s.manager_id : r.s.manager_id === sp.mgr));
  if (sp.status === "notsubmitted") rows = rows.filter((r) => r.status === "none" || r.status === "draft");
  else if (sp.status) rows = rows.filter((r) => r.status === sp.status);
  rows = [...rows].sort((a, b) => a.dept.localeCompare(b.dept) || a.s.full_name.localeCompare(b.s.full_name));

  const byDept = d.depts.map((x) => {
    const mine = all.filter((r) => r.s.department_id === x.id);
    return { x, mgr: (x.manager_id && d.user.get(x.manager_id)?.name) || "No manager", total: mine.length,
      submitted: mine.filter((r) => r.status !== "none" && r.status !== "draft").length,
      reviewed: mine.filter((r) => r.status === "reviewed" || r.status === "completed").length,
      waiting: mine.filter((r) => r.status === "submitted").length };
  }).filter((x) => x.total > 0).sort((a, b) => deptPath(a.x.id, d.depts).localeCompare(deptPath(b.x.id, d.depts)));

  const q = (extra: Partial<SP>) => "/dashboard?" + new URLSearchParams(Object.entries({ ...sp, ...extra }).filter(([, v]) => v) as [string, string][]).toString();
  const scope = isHr ? "all" : "team";
  const managers = d.users.filter((u) => u.role === "manager");
  const tiles: [string, number, string, string][] = [
    ["Total staff", all.length, "", "text-stone-900"], ["Not yet submitted", count("none", "draft"), "notsubmitted", "text-stone-900"],
    ["Waiting for manager", count("submitted"), "submitted", "text-stone-900"], ["Waiting for HR", count("reviewed"), "reviewed", "text-stone-900"], ["Completed", count("completed"), "completed", "text-stone-900"],
  ];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">{isHr ? "HR Dashboard" : "My team"}</h1><p className="text-stone-500">{cycle.name}, {cycle.period}</p></div>
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-primary" href={`/api/pdf?scope=${scope}`}><IconDownload width={18} height={18} /> All forms (PDF)</a>
          <a className="btn" href={`/api/export?scope=${scope}`}><IconDownload width={18} height={18} /> Excel</a>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tiles.map(([label, n, st, c]) => (
          <Link key={label} href={q({ status: st })} className="card !p-4 transition-colors duration-150 hover:bg-stone-100">
            <b className={`block font-serif text-4xl font-semibold ${c}`}>{n}</b><span className="text-sm font-semibold text-stone-700">{label}</span>
          </Link>
        ))}
      </div>

      {isHr && (
        <section className="card mb-5 !p-0 overflow-hidden">
          <h2 className="px-5 pt-5 font-serif text-2xl font-semibold">Progress by department</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-[640px]">
            <thead><tr><th className="th">Department</th><th className="th">Manager</th><th className="th">Staff filed</th><th className="th">Manager reviewed</th><th className="th"></th></tr></thead>
            <tbody>{byDept.map((r) => (
              <tr key={r.x.id}>
                <td className="td font-semibold">{deptPath(r.x.id, d.depts)}</td><td className="td">{r.mgr}</td>
                <td className="td"><span className={r.submitted === r.total ? "font-semibold text-emerald-700" : ""}>{r.submitted}/{r.total}</span></td>
                <td className="td">{r.reviewed}/{r.submitted}{r.waiting > 0 && <span className="badge ml-2 bg-sky-100 text-sky-800">{r.waiting} waiting</span>}</td>
                <td className="td whitespace-nowrap text-right"><Link className="font-semibold text-stone-900 underline underline-offset-4 hover:decoration-2" href={q({ dept: r.x.id })}>View</Link> <a className="ml-4 font-semibold text-stone-900 underline underline-offset-4 hover:decoration-2" href={`/api/pdf?scope=all&dept=${r.x.id}`}>PDF</a></td>
              </tr>))}
              {byDept.length === 0 && <tr><td colSpan={5} className="td text-stone-500">No staff yet. Add departments and staff in Set-up.</td></tr>}
            </tbody>
          </table></div>
        </section>
      )}

      <section className="card !p-0 overflow-hidden">
        <h2 className="px-5 pt-5 font-serif text-2xl font-semibold">{isHr ? "All staff forms" : "My team's forms"}</h2>
        {isHr && (
          <form method="get" className="flex flex-wrap items-center gap-2 px-5 py-3">
            <select name="dept" defaultValue={sp.dept ?? ""} aria-label="Department" className="field !w-auto"><option value="">All departments</option>{[...d.depts].sort((a, b) => deptPath(a.id, d.depts).localeCompare(deptPath(b.id, d.depts))).map((x) => <option key={x.id} value={x.id}>{deptPath(x.id, d.depts)}</option>)}</select>
            <select name="mgr" defaultValue={sp.mgr ?? ""} aria-label="Manager" className="field !w-auto"><option value="">All managers</option><option value="none">No manager</option>{managers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
            <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="field !w-auto">
              <option value="">All statuses</option><option value="notsubmitted">Not yet submitted</option><option value="submitted">Waiting for manager</option><option value="reviewed">Waiting for HR</option><option value="completed">Completed</option>
            </select>
            <button className="btn">Filter</button>{(sp.dept || sp.mgr || sp.status) && <Link href="/dashboard" className="text-sm font-semibold text-stone-900">Clear</Link>}
          </form>
        )}
        <div className="overflow-x-auto"><table className="w-full min-w-[640px]">
          <thead><tr><th className="th">Name</th><th className="th">Department</th>{isHr && <th className="th">Manager</th>}<th className="th">Status</th><th className="th">Final rating</th><th className="th"></th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const done = r.status === "reviewed" || r.status === "completed";
              const filed = r.a && r.status !== "draft";
              return (
                <tr key={r.s.id}>
                  <td className="td"><b>{r.s.full_name}</b><div className="text-xs text-stone-500">{r.s.job_title}</div></td>
                  <td className="td">{r.dept}</td>{isHr && <td className="td">{r.mgr}</td>}
                  <td className="td"><span className={`badge ${tone[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                  <td className="td">{done ? scoreLabel(r.a?.manager.final) : ""}</td>
                  <td className="td whitespace-nowrap text-right">{filed ? (
                    <span className="inline-flex gap-2">
                      <Link className={`btn !min-h-11 !px-3 ${r.status === "submitted" ? "btn-primary" : ""}`} href={`/review/${r.a!.id}`}>{r.status === "submitted" ? "Review" : "Open"}</Link>
                      <a className="btn !min-h-11 !px-3" href={`/api/pdf/${r.a!.id}?download=1`} aria-label={`Download PDF for ${r.s.full_name}`}>PDF</a>
                    </span>) : <span className="text-xs text-stone-600">Not submitted</span>}</td>
                </tr>);
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="td text-stone-500">Nothing to show.</td></tr>}
          </tbody>
        </table></div>
      </section>
    </>
  );
}
