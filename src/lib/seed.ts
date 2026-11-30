import { get, list, put } from "./store";
import type { Department, TemplateRec } from "./types";

const body = (o: { biz: string[]; ops: string[]; dev: string[]; gen: string[]; beh: string[]; fun: string[] }) =>
  `# KEY CONTRIBUTIONS\n## Business Objectives\n${o.biz.join("\n")}\n## Operational Objectives\n${o.ops.join("\n")}\n## Development Objective\n${o.dev.join("\n")}\n` +
  `# COMPETENCY RATING\n## Generic\n${o.gen.join("\n")}\n## Behavioural\n${o.beh.join("\n")}\n## Functional\n${o.fun.join("\n")}\n`;

// Shared by the Processing forms (Packaged Foods + Quality Assurance)
const PROC = {
  ops: ["SOP Adherence", "Health, Safety & Environment (HSE) Compliance", "Equipment/Line Utilization"],
  dev: ["New Skill Acquired/Learned (in relation to business)", "Process Improvement Initiatives Contributed"],
  gen: ["Policy compliance", "Quality of Service Delivery", "Professional Knowledge"],
  beh: ["Accountability", "Confidentiality", "Integrity", "Drive and Resilience"],
  fun: ["Technical Proficiency (Processing / Production / QA)", "Problem-Solving & Decision-Making", "Reporting & Record Keeping"],
};

export const SEED_TEMPLATES: TemplateRec[] = [
  { id: "tpl-default", name: "Default (all other departments)", department_id: null, level: "all", body: body({
    biz: ["Achievement of departmental targets", "Quality and accuracy of work", "Timeliness of delivery", "Stakeholder / customer service"],
    ops: ["Process improvement and efficiency", "Teamwork and collaboration", "Compliance with policies and procedures"],
    dev: ["New skill acquired/learned (in relation to business) / People development"],
    gen: ["Policy, SOP formulation/Implementation", "Quality of Service Delivery", "Professional Knowledge"],
    beh: ["Accountability", "Personal Effectiveness", "Integrity", "Drive and Resilience"],
    fun: ["Strategic planning/ support", "Operation management", "People management/Team work"] }) },
  { id: "tpl-hr", name: "Human Resources - Staff", department_id: "dept-hr", level: "staff", body: body({
    biz: ["Employee documentation", "Compliance and Risk Management", "Staff headcount", "Employee retention/engagements", "Employee Relation"],
    ops: ["Improve employee Satisfaction", "Champion inclusive corporate culture align with company values", "Implement policies for employee wellbeing"],
    dev: ["New Skill Acquired/Learned (in relation to business) / People development"],
    gen: ["Policy, SOP formulation/Implementation", "Quality of Service Delivery", "Professional Knowledge"],
    beh: ["Accountability", "Personal Effectiveness", "Integrity", "Drive and Resilience"],
    fun: ["Strategic planning/ support", "Operation management", "People management/Team work"] }) },
  { id: "tpl-pf", name: "Packaged Foods - Staff", department_id: "dept-packaged-foods", level: "staff", body: body({
    biz: ["Volume of Tomatoes Processed", "Processing Yield Efficiency", "Cartons Produced to Spec", "Daily Production output vs plan", "Product Rejection Rate"], ...PROC }) },
  { id: "tpl-qa", name: "Quality Assurance - Staff", department_id: "dept-qa", level: "staff", body: body({
    biz: ["Product Rejection Rate", "Regulatory Compliance (NAFDAC/FSSAI)", "Customer Complaint Rate", "Shelf-Life Compliance Rate", "First-Pass Quality Rate"], ...PROC }) },
];

const SEED_DEPTS: Department[] = [
  { id: "dept-hr", name: "Human Resources", parent_id: null, manager_id: null },
  { id: "dept-processing", name: "Processing", parent_id: null, manager_id: null },
  { id: "dept-packaged-foods", name: "Packaged Foods", parent_id: "dept-processing", manager_id: null },
  { id: "dept-qa", name: "Quality Assurance", parent_id: "dept-processing", manager_id: null },
];

/** One-time: add the starter departments and question sets (HR can edit or delete them later). */
export async function seedQuestionSets() {
  if (await get("settings", "seeded_questions_v1")) return;
  const depts = await list<Department>("departments");
  const byName = new Map(depts.map((d) => [d.name.toLowerCase(), d.id]));
  const remap = new Map<string, string>(); // seed id -> existing id (if HR already created a department with that name)
  for (const d of SEED_DEPTS) { const ex = byName.get(d.name.toLowerCase()); if (ex) remap.set(d.id, ex); }
  const rid = (id: string | null | undefined) => (id ? remap.get(id) ?? id : null);
  for (const d of SEED_DEPTS) if (!remap.has(d.id)) await put("departments", d.id, { ...d, parent_id: rid(d.parent_id) });
  for (const t of SEED_TEMPLATES) await put("templates", t.id, { ...t, department_id: rid(t.department_id) });
  await put("settings", "seeded_questions_v1", { id: "seeded_questions_v1", value: new Date().toISOString() });
}
