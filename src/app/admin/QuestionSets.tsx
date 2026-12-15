"use client";
import { useMemo, useState } from "react";
import { parseTemplate, resolveTemplate, deptPath } from "@/lib/template";
import { LEVELS, levelLabel, type Department, type Level, type TemplateRec } from "@/lib/types";
import { IconPlus } from "@/components/Icons";

type G = { title: string; items: string[] };
type Draft = { id: string; name: string; department_id: string; level: "all" | Level; ind: G[]; comp: G[] };
type StaffLite = { department_id: string; level?: Level };

const toGroups = (gs: { title: string; items: { label: string }[] }[]): G[] => gs.map((g) => ({ title: g.title, items: g.items.map((i) => i.label) }));
const toBody = (d: Draft) => {
  const part = (h: string, gs: G[]) => `# ${h}\n` + gs.filter((g) => g.items.some((i) => i.trim())).map((g) => `## ${g.title.trim() || "General"}\n` + g.items.map((i) => i.trim()).filter(Boolean).join("\n")).join("\n") + "\n";
  return part("KEY CONTRIBUTIONS", d.ind) + part("COMPETENCY RATING", d.comp);
};
const fromRec = (t: TemplateRec, copy = false): Draft => {
  const p = parseTemplate(t.body);
  return { id: copy ? "" : t.id, name: copy ? `${t.name} (copy)` : t.name, department_id: copy ? "" : t.department_id ?? "", level: copy ? "all" : t.level, ind: toGroups(p.indicators), comp: toGroups(p.competencies) };
};

export default function QuestionSets({ templates, depts, staff, call }: {
  templates: TemplateRec[]; depts: Department[]; staff: StaffLite[]; call: (b: Record<string, unknown>, ok?: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const label = (id: string | null) => (id ? deptPath(id, depts, " › ") : "All departments");
  const used = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of staff) { const t = resolveTemplate({ department_id: s.department_id || null, level: s.level }, depts, templates); if (t) m.set(t.id, (m.get(t.id) ?? 0) + 1); }
    return m;
  }, [staff, depts, templates]);
  const deptOptions = [...depts].sort((a, b) => label(a.id).localeCompare(label(b.id)));

  if (draft) {
    const set = (x: Partial<Draft>) => setDraft({ ...draft, ...x });
    const section = (key: "ind" | "comp", title: string) => {
      const groups = draft[key];
      const upd = (gi: number, g: Partial<G>) => set({ [key]: groups.map((x, i) => (i === gi ? { ...x, ...g } : x)) } as Partial<Draft>);
      return (
        <div className="space-y-3">
          <h3 className="rounded-lg bg-tomato-600 px-3 py-2 text-sm font-extrabold uppercase tracking-wide text-white">{title}</h3>
          {groups.map((g, gi) => (
            <div key={gi} className="rounded-xl border border-stone-200 p-3">
              <div className="mb-2 flex gap-2">
                <input className="field font-bold" aria-label="Group heading" placeholder="Group heading (e.g. Business Objectives)" value={g.title} onChange={(e) => upd(gi, { title: e.target.value })} />
                <button type="button" className="btn btn-danger !min-h-11" onClick={() => confirm("Remove this whole group?") && set({ [key]: groups.filter((_, i) => i !== gi) } as Partial<Draft>)}>Remove group</button>
              </div>
              <div className="space-y-2">
                {g.items.map((it, ii) => (
                  <div key={ii} className="flex gap-2">
                    <input className="field" aria-label="Question" placeholder="Question / contribution" value={it} onChange={(e) => upd(gi, { items: g.items.map((x, i) => (i === ii ? e.target.value : x)) })} />
                    <button type="button" className="btn !px-3" aria-label="Remove question" onClick={() => upd(gi, { items: g.items.filter((_, i) => i !== ii) })}>×</button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn mt-2 !min-h-9" onClick={() => upd(gi, { items: [...g.items, ""] })}><IconPlus width={16} height={16} /> Add question</button>
            </div>
          ))}
          <button type="button" className="btn" onClick={() => set({ [key]: [...groups, { title: "", items: [""] }] } as Partial<Draft>)}><IconPlus width={16} height={16} /> Add group</button>
        </div>
      );
    };
    return (
      <section className="card space-y-5">
        <h2 className="text-lg font-extrabold">{draft.id ? "Edit question set" : "New question set"}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className="label">Name</label><input className="field" value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Quality Assurance - Supervisors" /></div>
          <div><label className="label">Applies to department</label>
            <select className="field" value={draft.department_id} onChange={(e) => set({ department_id: e.target.value })}>
              <option value="">All departments</option>{deptOptions.map((d) => <option key={d.id} value={d.id}>{label(d.id)}</option>)}
            </select></div>
          <div><label className="label">Applies to level</label>
            <select className="field" value={draft.level} onChange={(e) => set({ level: e.target.value as Draft["level"] })}>
              <option value="all">All levels</option>{LEVELS.map((l) => <option key={l.v} value={l.v}>{l.label} only</option>)}
            </select></div>
        </div>
        <p className="text-sm text-stone-500">Choosing a department also covers its sub-departments, unless a sub-department has its own set.</p>
        {section("ind", "Section B – 1. Key contributions")}
        {section("comp", "Section B – 2. Competency rating")}
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={async () => { if (await call({ op: "template_save", id: draft.id, name: draft.name, department_id: draft.department_id, level: draft.level, body: toBody(draft) }, "Question set saved.")) setDraft(null); }}>Save question set</button>
          <button className="btn" onClick={() => setDraft(null)}>Cancel</button>
        </div>
      </section>
    );
  }

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">Question sets</h2>
        <button className="btn btn-primary" onClick={() => setDraft({ id: "", name: "", department_id: "", level: "all", ind: [{ title: "Business Objectives", items: [""] }], comp: [{ title: "Generic", items: [""] }] })}><IconPlus width={16} height={16} /> New question set</button>
      </div>
      <div className="rounded-xl bg-stone-100 p-3 text-sm text-stone-700">
        Each person gets the <b>most specific</b> set: their own sub-department first, then the parent department, then &quot;All departments&quot;. A set for their exact <b>level</b> (Staff, Supervisor, Manager) beats a set for all levels.
        Anyone without a matching set receives the default set.
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px]">
        <thead><tr><th className="th">Name</th><th className="th">Department</th><th className="th">Level</th><th className="th">Used by</th><th className="th"></th></tr></thead>
        <tbody>{[...templates].sort((a, b) => label(a.department_id).localeCompare(label(b.department_id)) || a.name.localeCompare(b.name)).map((t) => (
          <tr key={t.id}>
            <td className="td font-bold">{t.name}</td><td className="td">{label(t.department_id)}</td>
            <td className="td">{t.level === "all" ? "All levels" : levelLabel(t.level)}</td><td className="td">{used.get(t.id) ?? 0} staff</td>
            <td className="td"><div className="flex flex-wrap justify-end gap-2">
              <button className="btn !min-h-9" onClick={() => setDraft(fromRec(t))}>Edit</button>
              <button className="btn !min-h-9" onClick={() => setDraft(fromRec(t, true))}>Duplicate</button>
              {t.id !== "tpl-default" && <button className="btn btn-danger !min-h-9" onClick={() => confirm(`Delete "${t.name}"? Affected staff will use the next matching set.`) && call({ op: "template_delete", id: t.id }, "Deleted.")}>Delete</button>}
            </div></td>
          </tr>))}
        </tbody>
      </table></div>
      <p className="text-xs text-stone-500">Forms already submitted keep the questions they were answered with. A form that is still blank updates automatically.</p>
    </section>
  );
}
