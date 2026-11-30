import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaffAccess } from "@/lib/staffAccess";
import { currentCycle, directory } from "@/lib/service";
import { deptPath, subtreeIds } from "@/lib/template";
import { list } from "@/lib/store";
import type { AppraisalRec } from "@/lib/types";
import Steps from "@/components/Steps";
import { IconArrowLeft, IconChevronRight, IconFolder } from "@/components/Icons";
import NameList from "./NameList";

export const dynamic = "force-dynamic";

export default async function Names({ params }: { params: Promise<{ deptId: string }> }) {
  const { deptId } = await params;
  await requireStaffAccess(`/staff/${deptId}`);
  const [d, cycle] = await Promise.all([directory(), currentCycle()]);
  const dept = d.dept.get(deptId);
  if (!dept) notFound();
  const status = new Map((await list<AppraisalRec>("appraisals")).filter((a) => a.cycle_id === cycle.id).map((a) => [a.staff_id, a.status]));
  const active = d.staff.filter((s) => s.active);
  const subs = d.depts.filter((x) => x.parent_id === deptId)
    .map((x) => ({ ...x, n: active.filter((s) => s.department_id && subtreeIds(x.id, d.depts).includes(s.department_id)).length }))
    .filter((x) => x.n > 0).sort((a, b) => a.name.localeCompare(b.name));
  const people = active.filter((s) => s.department_id === deptId).sort((a, b) => a.full_name.localeCompare(b.full_name))
    .map((s) => ({ id: s.id, name: s.full_name, title: s.job_title, done: !!status.get(s.id) && status.get(s.id) !== "draft" }));
  const back = dept.parent_id ? `/staff/${dept.parent_id}` : "/staff";
  const path = deptPath(deptId, d.depts, " › ");
  return (
    <>
      <Steps current={subs.length && !people.length ? 1 : 2} />
      <p className="mb-2"><Link className="inline-flex items-center gap-1 text-sm font-semibold text-tomato-700 hover:underline" href={back}><IconArrowLeft width={16} height={16} /> Back</Link></p>
      <h1 className="h1">{dept.name}</h1>
      <p className="mb-5 text-stone-500">{path !== dept.name ? path : "Select your section or name below."}</p>

      {subs.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-olive-700">Select your section</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {subs.map((x) => (
              <Link key={x.id} href={`/staff/${x.id}`} className="card flex items-center gap-3 transition hover:-translate-y-0.5 hover:border-tomato-500 hover:shadow-md">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-olive-50 text-olive-700"><IconFolder width={20} height={20} /></span>
                <span className="flex-1"><span className="block font-extrabold text-stone-900">{x.name}</span><span className="text-sm text-stone-500">{x.n} staff</span></span>
                <IconChevronRight className="text-stone-400" />
              </Link>
            ))}
          </div>
        </section>
      )}
      {people.length > 0 && (
        <section>
          {subs.length > 0 && <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-olive-700">Or select your name ({dept.name})</h2>}
          {subs.length === 0 && <p className="mb-3 text-stone-500">Select your name to open your form.</p>}
          <NameList people={people} />
        </section>
      )}
      {subs.length === 0 && people.length === 0 && <div className="banner border-sky-200 bg-sky-50 text-sky-900">No staff have been added to this department yet.</div>}
    </>
  );
}
