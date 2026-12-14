"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Appraisal, Career, Group, ManagerData, SelfData } from "@/lib/types";
import { SCALE, STATUS_LABEL } from "@/lib/types";
import type { ActionDef } from "@/lib/access";
import { IconCheck, IconCheckCircle, IconDownload, IconPen, IconPrinter, IconSend, IconUndo } from "./Icons";
import SignaturePad from "./SignaturePad";
import FormLockCard from "./FormLockCard";

type Props = {
  appraisal: Appraisal; period: string;
  canEditSelf: boolean; canEditMgr: boolean; showMgr: boolean;
  isStaff: boolean; apiUrl: string; pdfUrl: string; actions: ActionDef[];
  /** staff only: lets the owner lock the form with a personal password */
  lock?: { hasPassword: boolean; url: string };
};
const emptyCareer = (): Career[] => Array.from({ length: 5 }, () => ({ area: "", training: "", duration: "" }));
const badgeTone: Record<string, string> = { draft: "bg-stone-200 text-stone-900", submitted: "bg-sky-100 text-sky-900", reviewed: "bg-indigo-100 text-indigo-900", completed: "bg-emerald-100 text-emerald-900" };

function Pills({ value, onChange, disabled, label, tone }: { value?: number; onChange: (n: number) => void; disabled: boolean; label: string; tone: "staff" | "mgr" }) {
  const on = tone === "staff" ? "border-sea-600 bg-sea-600 text-white" : "border-sea-600 bg-sea-600 text-white";
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {SCALE.map((s) => {
        const sel = value === s.v;
        return (
          <button key={s.v} type="button" role="radio" aria-checked={sel} disabled={disabled} onClick={() => onChange(s.v)}
            className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-center leading-tight transition-colors duration-150 ${sel ? on : "border-stone-300 bg-white text-stone-700 hover:border-stone-400 hover:bg-stone-50"} ${disabled && !sel ? "opacity-40" : ""} ${disabled ? "cursor-default" : "cursor-pointer"}`}>
            {sel && <IconCheck width={16} height={16} strokeWidth={3} />}<span className="text-sm font-semibold">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function AppraisalForm(p: Props) {
  const router = useRouter();
  const a = p.appraisal;
  const [self, setSelf] = useState<SelfData>(a.self);
  const [mgr, setMgr] = useState<ManagerData>({ ...a.manager, career: a.manager.career?.length ? a.manager.career : emptyCareer() });
  const [saveState, setSaveState] = useState<"idle" | "dirty" | "saving" | "saved" | "error">("idle");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const [hrSig, setHrSig] = useState("");
  const [hasPw, setHasPw] = useState(p.lock?.hasPassword ?? true);
  const first = useRef(true);
  const editable = p.canEditSelf || p.canEditMgr;

  const ids = [...a.template.indicators, ...a.template.competencies].flatMap((g) => g.items.map((i) => i.id));
  const answered = ids.filter((k) => (p.canEditMgr ? mgr.scores?.[k] : self.scores?.[k])).length;

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!editable) return;
    setSaveState("dirty");
    const t = setTimeout(async () => {
      setSaveState("saving");
      const r = await fetch(p.apiUrl, { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save", self: p.canEditSelf ? self : undefined, manager: p.canEditMgr ? mgr : undefined }) });
      setSaveState(r.ok ? "saved" : "error");
    }, 1200);
    return () => clearTimeout(t);
  }, [self, mgr]); // eslint-disable-line

  async function run(def: ActionDef) {
    if (def.action === "submit" && p.lock && !hasPw) { setErr("Please lock your form with a password first (the \"Lock your form\" box above the signatures), then submit."); document.getElementById("lock")?.scrollIntoView({ behavior: "smooth" }); return; }
    const needSig = (def.action === "submit" && !self.signature) || (def.action === "complete_review" && !mgr.signature) || (def.action === "hr_sign" && !hrSig);
    if (needSig) { setErr("Please sign in the signature box at the bottom of the form before you continue (draw it, or upload / paste a picture of your signature)."); window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); return; }
    if (def.confirm && !window.confirm(def.confirm)) return;
    setBusy(true); setErr("");
    const r = await fetch(p.apiUrl, { method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: def.action, self: p.canEditSelf ? self : undefined, manager: p.canEditMgr ? mgr : undefined, hr: def.action === "hr_sign" ? { signature: hrSig } : undefined }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error || "Something went wrong."); setTouched(true); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    window.scrollTo({ top: 0 });
    router.refresh();
    window.location.reload();
  }
  const setS = (x: Partial<SelfData>) => setSelf((s) => ({ ...s, ...x }));
  const setM = (x: Partial<ManagerData>) => setMgr((m) => ({ ...m, ...x }));

  const groups = (gs: Group[]) => gs.map((g) => (
    <div key={g.title} className="mb-4">
      <h3 className="mb-3 mt-8 font-serif text-xl font-semibold text-stone-900">{g.title}</h3>
      <div className="space-y-3">
        {g.items.map((it) => {
          const missing = touched && (p.canEditMgr ? !mgr.scores?.[it.id] : p.canEditSelf && !self.scores?.[it.id]);
          return (
            <div key={it.id} className={`rounded-2xl border bg-white p-4 ${missing ? "border-red-400 ring-2 ring-red-100" : "border-stone-200"}`}>
              <p className="mb-3 text-base font-semibold text-stone-900">{it.label}</p>
              <div className={`grid gap-4 ${p.showMgr ? "lg:grid-cols-2" : ""}`}>
                <div className="space-y-2">
                  <p className="text-base font-semibold text-stone-800">{p.isStaff ? "Your score" : "Staff score"}</p>
                  <Pills tone="staff" label={`Staff score for ${it.label}`} disabled={!p.canEditSelf} value={self.scores?.[it.id]} onChange={(n) => setS({ scores: { ...self.scores, [it.id]: n } })} />
                  <input className="field" aria-label={`Staff remarks for ${it.label}`} placeholder={p.canEditSelf ? "Remarks or example (optional)" : "No remarks"} readOnly={!p.canEditSelf}
                    value={self.remarks?.[it.id] ?? ""} onChange={(e) => setS({ remarks: { ...self.remarks, [it.id]: e.target.value } })} />
                </div>
                {p.showMgr && (
                  <div className="space-y-2">
                    <p className="text-base font-semibold text-stone-800">Manager score</p>
                    <Pills tone="mgr" label={`Manager score for ${it.label}`} disabled={!p.canEditMgr} value={mgr.scores?.[it.id]} onChange={(n) => setM({ scores: { ...mgr.scores, [it.id]: n } })} />
                    <input className="field" aria-label={`Manager remarks for ${it.label}`} placeholder={p.canEditMgr ? "Manager remarks (optional)" : "No remarks"} readOnly={!p.canEditMgr}
                      value={mgr.remarks?.[it.id] ?? ""} onChange={(e) => setM({ remarks: { ...mgr.remarks, [it.id]: e.target.value } })} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  ));
  const bar = (t: string) => <h2 className="mb-4 mt-12 font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">{t}</h2>;

  const turn = p.isStaff
    ? a.status === "draft" ? "Answer every question below, then press “Submit my form” at the bottom. Your answers save automatically."
      : "Your form has been submitted to your manager."
    : a.status === "draft" ? "The staff member has not submitted yet."
    : a.status === "submitted" ? (p.canEditMgr ? "Your turn: read the staff member's answers, give your own score for every question, add your comments and career plan, then submit your review." : "Waiting for the manager's review.")
    : a.status === "reviewed" ? "The manager has submitted. Waiting for HR confirmation." : "This appraisal is completed.";

  const sig = (title: string, o: { editable: boolean; value?: string; set?: (v: string) => void; name?: string; at?: string }) => (
    <div className="min-h-24 rounded-xl border border-dashed border-stone-400 p-3">
      <p className="flex items-center gap-2 text-base font-semibold text-stone-800"><IconPen width={18} height={18} className="text-sea-700" />{title}</p>
      {o.editable ? <SignaturePad label={`${title} signature`} value={o.value} onChange={(v) => o.set?.(v)} />
        : o.value ? (
          <>{/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.value} alt={`${title} signature`} width={240} height={80} className="mt-2 h-20 w-auto max-w-full object-contain" />
            {o.name && <p className="text-sm text-stone-700">{o.name}{o.at ? `, ${new Date(o.at).toLocaleString("en-GB")}` : ""}</p>}</>
        ) : o.name ? <><p className="mt-1 font-serif text-xl">{o.name}</p><p className="text-sm text-stone-600">{new Date(o.at!).toLocaleString("en-GB")}</p></>
        : <p className="mt-2 text-base text-stone-600">Not signed yet</p>}
    </div>
  );
  const hrEditable = p.actions.some((d) => d.action === "hr_sign");
  const anySign = p.canEditSelf || p.canEditMgr || hrEditable;
  const actIcon = (a: string) => a === "submit" || a === "complete_review" ? <IconSend width={18} height={18} /> : a === "hr_sign" ? <IconCheckCircle width={18} height={18} /> : <IconUndo width={18} height={18} />;

  return (
    <div className="pb-28">
      {p.isStaff && a.status !== "draft" && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="flex items-center gap-2 text-lg font-semibold text-emerald-800"><IconCheckCircle width={24} height={24} /> Submitted. Thank you, {a.employee_name.split(" ")[0]}.</p>
          <p className="mb-3 text-sm text-emerald-900">Your manager will now review your form. You can keep a copy:</p>
          <div className="flex flex-wrap gap-2">
            <a className="btn btn-primary" href={`${p.pdfUrl}?download=1`}><IconDownload width={18} height={18} /> Download PDF</a>
            <a className="btn" href={p.pdfUrl} target="_blank"><IconPrinter width={18} height={18} /> View / Print</a>
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="h1">Annual Employee Performance Evaluation</h1>
            <p className="text-stone-500">{p.period}</p>
          </div>
          <span className={`badge ${badgeTone[a.status]}`}>{STATUS_LABEL[a.status]}</span>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {[["Full name", a.employee_name], ["Department", a.department], ["Job title", a.job_title], ["Date of employment", a.date_of_employment], ["Line manager", a.manager_name || "Not assigned"], ["Evaluation period", p.period]].map(([k, v]) => (
            <div key={k}><dt className="label">{k}</dt><dd className="field flex items-center bg-stone-100">{v || "—"}</dd></div>
          ))}
        </dl>
      </div>

      {err && <div className="banner mt-4 border-red-300 bg-red-50 text-red-800" role="alert">{err}</div>}
      <div className="banner mt-4 border-sky-200 bg-sky-50 text-sky-900">{turn}</div>

      <details className="card mb-2 text-sm">
        <summary className="cursor-pointer font-semibold">How to fill in this form</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-stone-700">
          <li>Section A is the self-assessment, completed by the staff member.</li>
          <li>Rate each row as Exceeds Expectation, Meets Expectation, Satisfactory or Must Improve.</li>
          <li>Tap an option to score. Add a short remark or example if you like.</li>
          <li>The staff member and the Line Manager should discuss the ratings and development needs together.</li>
          <li>Sign in the signature box at the bottom before you submit: draw it with your finger or mouse, or upload / paste a picture of your signature. The Line Manager signs when submitting their review; HR signs when confirming.</li>
        </ul>
      </details>

      {bar("Section A: Self assessment / personal development review")}
      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="ach">1. List some outstanding targets / responsibilities and achievements performed by you during the period under review.</label>
          <textarea id="ach" className="field min-h-44" readOnly={!p.canEditSelf} value={self.achievements ?? ""} onChange={(e) => setS({ achievements: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="sug">2. Give any suggestions you may have that will enhance your job, your department, and the company.</label>
          <textarea id="sug" className="field min-h-28" readOnly={!p.canEditSelf} value={self.suggestions ?? ""} onChange={(e) => setS({ suggestions: e.target.value })} />
        </div>
      </div>

      {bar("Section B – 1. Key contributions")}
      {groups(a.template.indicators)}
      {bar("Section B – 2. Competency rating")}
      {groups(a.template.competencies)}

      {bar("Comments & final rating")}
      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="ec">Employee&apos;s comments (if any)</label>
          <textarea id="ec" className="field min-h-24" readOnly={!p.canEditSelf} value={self.comments ?? ""} onChange={(e) => setS({ comments: e.target.value })} />
        </div>
        {p.showMgr ? (
          <>
            <div>
              <p className="label">Final rating (Manager)</p>
              <Pills tone="mgr" label="Final rating" disabled={!p.canEditMgr} value={mgr.final} onChange={(n) => setM({ final: n })} />
            </div>
            <div>
              <label className="label" htmlFor="mc">Manager&apos;s comments</label>
              <textarea id="mc" className="field min-h-24" readOnly={!p.canEditMgr} value={mgr.comments ?? ""} onChange={(e) => setM({ comments: e.target.value })} />
            </div>
            <div>
              <p className="label">Career development plans / needs</p>
              <div className="overflow-x-auto"><table className="w-full min-w-[560px]">
                <thead><tr><th className="th">Area for development</th><th className="th">Training / course to be attended</th><th className="th w-32">Duration</th></tr></thead>
                <tbody>{(mgr.career ?? emptyCareer()).map((c, i) => (
                  <tr key={i}>{(["area", "training", "duration"] as const).map((f) => (
                    <td key={f} className="p-1"><input className="field" aria-label={`${f} row ${i + 1}`} readOnly={!p.canEditMgr} value={c[f]}
                      onChange={(e) => { const n = [...(mgr.career ?? emptyCareer())]; n[i] = { ...n[i], [f]: e.target.value }; setM({ career: n }); }} /></td>
                  ))}</tr>
                ))}</tbody>
              </table></div>
            </div>
          </>
        ) : <p className="rounded-xl bg-stone-100 p-3 text-sm text-stone-600">Your manager will add their own scores, comments and development plan after you submit.</p>}
      </div>

      {p.lock && <FormLockCard url={p.lock.url} hasPassword={p.lock.hasPassword} onChange={setHasPw} />}

      <div className="card mt-4">
        <h3 className="mb-3 font-semibold">Sign-off</h3>
        <div className={`grid gap-3 ${anySign ? "" : "sm:grid-cols-3"}`}>
          {sig("Employee", { editable: p.canEditSelf, value: self.signature, set: (v) => setS({ signature: v }), name: self.signedName, at: self.signedAt })}
          {sig("Line Manager", { editable: p.canEditMgr, value: mgr.signature, set: (v) => setM({ signature: v }), name: mgr.signedName, at: mgr.signedAt })}
          {sig("HR Manager", { editable: hrEditable, value: hrEditable ? hrSig : a.hr.signature, set: setHrSig, name: a.hr.signedName, at: a.hr.signedAt })}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="w-full text-sm text-stone-600 sm:w-auto" aria-live="polite">
            {editable ? <>
              <b className="text-stone-900">{answered}/{ids.length}</b> answered,{" "}
              {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : saveState === "dirty" ? "Unsaved…" : saveState === "error" ? "Not saved - check your internet connection" : "Autosave on"}
            </> : "Read only"}
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <a className="btn flex-1 sm:flex-none" href={`${p.pdfUrl}?download=1`}><IconDownload width={18} height={18} /> PDF</a>
            <a className="btn hidden sm:inline-flex" href={p.pdfUrl} target="_blank"><IconPrinter width={18} height={18} /> Print</a>
            {p.actions.map((d) => (
              <button key={d.action} disabled={busy} onClick={() => run(d)} className={`btn flex-1 text-center sm:flex-none ${d.variant === "primary" ? "btn-primary" : d.variant === "danger" ? "btn-danger" : ""}`}>{actIcon(d.action)} {d.label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
