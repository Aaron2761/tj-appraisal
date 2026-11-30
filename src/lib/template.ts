import type { Department, Group, Staff, Template, TemplateRec } from "./types";

/** Default questions used for every department (different per-department questions can be added later). */
export const DEFAULT_TEMPLATE_BODY = `
# KEY INDICATORS
## Business Objectives
Achievement of departmental targets
Quality and accuracy of work
Timeliness of delivery
Stakeholder / customer service
## Operational Objectives
Process improvement and efficiency
Teamwork and collaboration
Compliance with policies and procedures
## Development Objective
New skill acquired/learned (in relation to business) / People development
# COMPETENCY RATING
## Generic
Policy, SOP formulation/Implementation
Quality of Service Delivery
Professional Knowledge
## Behavioural
Accountability
Personal Effectiveness
Integrity
Drive and Resilience
## Functional
Strategic planning/ support
Operation management
People management/Team work
`;

export function parseTemplate(body: string): Template {
  const out: Template = { indicators: [], competencies: [] };
  let target: Group[] = out.indicators;
  let group: Group | null = null;
  let n = 0;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("##")) { group = { title: line.replace(/^#+\s*/, ""), items: [] }; target.push(group); }
    else if (line.startsWith("#")) { target = line.toLowerCase().includes("compet") ? out.competencies : out.indicators; group = null; }
    else {
      if (!group) { group = { title: "General", items: [] }; target.push(group); }
      n += 1; group.items.push({ id: `i${n}`, label: line.replace(/^[-*•]\s*/, "") });
    }
  }
  return out;
}
export const allItems = (t: Template) =>
  [...t.indicators, ...t.competencies].flatMap((g) => g.items.map((i) => ({ ...i, group: g.title })));

/** Turn a template back into the simple text format (used by the question-set editor). */
export function serializeTemplate(t: Template): string {
  const part = (head: string, gs: Group[]) => `# ${head}\n` + gs.map((g) => `## ${g.title}\n` + g.items.map((i) => i.label).join("\n")).join("\n") + "\n";
  return part("KEY CONTRIBUTIONS", t.indicators) + part("COMPETENCY RATING", t.competencies);
}
export function templateError(t: Template): string | null {
  const n = (g: Group[]) => g.reduce((s, x) => s + x.items.filter((i) => i.label.trim()).length, 0);
  if (n(t.indicators) === 0) return "Add at least one question under Key Contributions.";
  if (n(t.competencies) === 0) return "Add at least one question under Competency Rating.";
  return null;
}

/* ---------- departments / sub-departments ---------- */
export function deptChain(id: string | null | undefined, depts: Department[]): string[] {
  const out: string[] = []; const map = new Map(depts.map((d) => [d.id, d]));
  let cur = id ? map.get(id) : undefined;
  while (cur && !out.includes(cur.id)) { out.push(cur.id); cur = cur.parent_id ? map.get(cur.parent_id) : undefined; }
  return out; // [department, its parent, grandparent...]
}
export function deptPath(id: string | null | undefined, depts: Department[], sep = " / "): string {
  const map = new Map(depts.map((d) => [d.id, d.name]));
  return deptChain(id, depts).reverse().map((x) => map.get(x)).join(sep);
}

/**
 * Pick the question set for a person: the closest department wins (their own sub-department first,
 * then the parent department, then "all departments"); within that, a set for their exact level
 * beats a set for all levels. Sets for a different level never apply.
 */
export function resolveTemplate(s: Pick<Staff, "department_id" | "level">, depts: Department[], templates: TemplateRec[]): TemplateRec | null {
  const chain = deptChain(s.department_id, depts);
  const level = s.level ?? "staff";
  let best: { t: TemplateRec; score: number } | null = null;
  for (const t of templates) {
    if (t.level !== "all" && t.level !== level) continue;
    const di = t.department_id ? chain.indexOf(t.department_id) : chain.length;
    if (di === -1) continue;
    const score = di * 2 + (t.level === level ? 0 : 1);
    if (!best || score < best.score) best = { t, score };
  }
  return best?.t ?? null;
}

export function subtreeIds(id: string, depts: Department[]): string[] {
  const out = [id];
  for (let i = 0; i < out.length; i++) for (const d of depts) if (d.parent_id === out[i] && !out.includes(d.id)) out.push(d.id);
  return out;
}
