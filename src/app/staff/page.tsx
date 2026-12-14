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
      <p className="mb-6 text-stone-600">{cycle.name}, {cycle.period}</p>
      {depts.length === 0 ? <div className="banner border-sky-200 bg-sky-50 text-sky-900">No departments have been set up yet. Please contact HR.</div> : (
        <div className="grid gap-2 sm:grid-cols-2">
          {depts.map((x) => (
            <Link key={x.id} href={`/staff/${x.id}`} className="row">
              <IconBuilding className="shrink-0 text-sea-700" />
              <span className="flex-1"><span className="block text-lg font-semibold text-stone-900">{x.name}</span><span className="text-sm text-stone-600">{x.n} staff</span></span>
              <IconChevronRight className="text-stone-600" />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
