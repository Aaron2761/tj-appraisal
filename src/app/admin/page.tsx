import { redirect } from "next/navigation";
import { getMe } from "@/lib/session";
import { currentCycle, directory } from "@/lib/service";
import { list } from "@/lib/store";
import { getStaffPassword } from "@/lib/staffAccess";
import type { TemplateRec } from "@/lib/types";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.role !== "hr") redirect("/dashboard");
  const [d, cycle, templates, staffPw] = await Promise.all([directory(), currentCycle(), list<TemplateRec>("templates"), getStaffPassword()]);
  return (
    <AdminClient meId={me.id} cycle={cycle} templates={templates} staffPassword={staffPw}
      depts={[...d.depts].sort((a, b) => a.name.localeCompare(b.name)).map((x) => ({ id: x.id, name: x.name, manager_id: x.manager_id ?? "", parent_id: x.parent_id ?? "" }))}
      users={[...d.users].sort((a, b) => a.name.localeCompare(b.name)).map((u) => ({ id: u.id, name: u.name, username: u.username, role: u.role, active: u.active, temp: u.tempPassword ?? "" }))}
      staff={d.staff.filter((s) => s.active).sort((a, b) => a.full_name.localeCompare(b.full_name)).map((s) => ({ id: s.id, full_name: s.full_name, job_title: s.job_title, date_of_employment: s.date_of_employment, department_id: s.department_id ?? "", manager_id: s.manager_id ?? "", level: s.level ?? "staff" }))} />
  );
}
