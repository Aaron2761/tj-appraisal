import Link from "next/link";
import { requireStaffAccess } from "@/lib/staffAccess";
import { currentCycle, directory } from "@/lib/service";
import { subtreeIds } from "@/lib/template";
import Steps from "@/components/Steps";
import { IconBuilding, IconChevronRight } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function StaffDepartments() {
  await requireStaffAccess("/staff");
  const [d, cycle] = await Promise.all([directory(), currentCycle()]);
  const depts = d.depts.filter((x) => !x.parent_id)
    .map((x) => ({ ...x, n: d.staff.filter((s) => s.active && s.department_id && subtreeIds(x.id, d.depts).includes(s.department_id)).length }))
    .filter((x) => x.n > 0).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Steps current={1} />
      <h1 className="h1">Select your department</h1>
      <p className="mb-5 text-stone-500">{cycle.name} · {cycle.period}</p>
      {depts.length === 0 ? <div className="banner border-sky-200 bg-sky-50 text-sky-900">No departments have been set up yet. Please contact HR.</div> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {depts.map((x) => (
            <Link key={x.id} href={`/staff/${x.id}`} className="card flex items-center gap-3 transition hover:-translate-y-0.5 hover:border-tomato-500 hover:shadow-md">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-tomato-50 text-tomato-600"><IconBuilding width={22} height={22} /></span>
              <span className="flex-1"><span className="block text-lg font-extrabold text-stone-900">{x.name}</span><span className="text-sm text-stone-500">{x.n} staff</span></span>
              <IconChevronRight className="text-stone-400" />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
