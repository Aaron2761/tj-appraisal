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
      <p className="mb-2"><Link className="inline-flex items-center gap-1 text-sm font-semibold text-stone-900 underline underline-offset-4 hover:decoration-2" href={back}><IconArrowLeft width={16} height={16} /> Back</Link></p>
      <h1 className="h1">{dept.name}</h1>
      <p className="mb-6 text-stone-600">{path !== dept.name ? path : "Select your section or name below."}</p>

      {subs.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-3 font-serif text-2xl font-semibold text-stone-900">Choose your section</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {subs.map((x) => (
              <Link key={x.id} href={`/staff/${x.id}`} className="row">
                <IconFolder className="shrink-0 text-sea-700" />
                <span className="flex-1"><span className="block text-lg font-semibold text-stone-900">{x.name}</span><span className="text-sm text-stone-600">{x.n} staff</span></span>
                <IconChevronRight className="text-stone-600" />
              </Link>
            ))}
          </div>
        </section>
      )}
      {people.length > 0 && (
        <section>
          {subs.length > 0 && <h2 className="mb-3 font-serif text-2xl font-semibold text-stone-900">Or choose your name in {dept.name}</h2>}
          {subs.length === 0 && <p className="mb-3 text-stone-600">Choose your name to open your form.</p>}
          <NameList people={people} />
        </section>
      )}
      {subs.length === 0 && people.length === 0 && <div className="banner border-sky-200 bg-sky-50 text-sky-900">No staff have been added to this department yet.</div>}
    </>
  );
}
