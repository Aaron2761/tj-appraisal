import { get, list, put, uid } from "./store";
import { DEFAULT_TEMPLATE_BODY, deptPath, parseTemplate, resolveTemplate } from "./template";
import type { Appraisal, AppraisalRec, Cycle, Department, Staff, TemplateRec, User } from "./types";

export async function currentCycle(): Promise<Cycle> {
  const c = (await list<Cycle>("cycles")).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return c[0];
}

/** Everything needed to show names/departments next to appraisal records. */
export async function directory() {
  const [staff, depts, users] = await Promise.all([list<Staff>("staff"), list<Department>("departments"), list<User>("users")]);
  return {
    staff, depts, users,
    dept: new Map(depts.map((d) => [d.id, d])),
    user: new Map(users.map((u) => [u.id, u])),
    staffById: new Map(staff.map((s) => [s.id, s])),
  };
}
type Dir = Awaited<ReturnType<typeof directory>>;

export function toView(a: AppraisalRec, d: Dir, period: string): Appraisal | null {
  const s = d.staffById.get(a.staff_id);
  if (!s) return null;
  return {
    ...a, period,
    employee_name: s.full_name, job_title: s.job_title, date_of_employment: s.date_of_employment,
    department: deptPath(s.department_id, d.depts),
    manager_name: (s.manager_id && d.user.get(s.manager_id)?.name) || "",
  };
}

export async function getView(id: string): Promise<{ a: Appraisal; staff: Staff } | null> {
  const rec = await get<AppraisalRec>("appraisals", id);
  if (!rec) return null;
  const [d, cycle] = await Promise.all([directory(), get<Cycle>("cycles", rec.cycle_id)]);
  const a = toView(rec, d, cycle?.period ?? "");
  return a ? { a, staff: d.staffById.get(rec.staff_id)! } : null;
}

/** The question set this person should answer, based on department/sub-department and level. */
export async function templateFor(s: Staff) {
  const [depts, templates] = await Promise.all([list<Department>("departments"), list<TemplateRec>("templates")]);
  return parseTemplate(resolveTemplate(s, depts, templates)?.body || DEFAULT_TEMPLATE_BODY);
}

/** Find (or create) this person's form for the current period. */
export async function openAppraisal(staffId: string): Promise<string | null> {
  const s = await get<Staff>("staff", staffId);
  if (!s || !s.active) return null;
  const cycle = await currentCycle();
  const existing = (await list<AppraisalRec>("appraisals")).find((a) => a.cycle_id === cycle.id && a.staff_id === staffId);
  if (existing) {
    // untouched draft: pick up any change HR made to the question sets / department / level
    const untouched = existing.status === "draft" && !existing.self.achievements && !Object.keys(existing.self.scores ?? {}).length;
    if (untouched) await put("appraisals", existing.id, { ...existing, template: await templateFor(s) });
    return existing.id;
  }
  const rec: AppraisalRec = {
    id: uid(), cycle_id: cycle.id, staff_id: staffId, status: "draft", template: await templateFor(s),
    self: {}, manager: {}, hr: {}, submitted_at: null, reviewed_at: null, completed_at: null, updated_at: new Date().toISOString(),
  };
  await put("appraisals", rec.id, rec);
  return rec.id;
}
