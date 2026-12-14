"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { deptPath } from "@/lib/template";
import { LEVELS, type Level, type TemplateRec } from "@/lib/types";
import { IconCheck, IconPlus } from "@/components/Icons";
import QuestionSets from "./QuestionSets";

type Dept = { id: string; name: string; manager_id: string; parent_id: string };
type U = { id: string; name: string; username: string; role: "hr" | "manager"; active: boolean; temp: string };
type S = { id: string; full_name: string; job_title: string; date_of_employment: string; department_id: string; manager_id: string; level: Level };
type Cycle = { id: string; name: string; period: string };
type Cred = { name: string; username: string; password: string; kind?: "form" };
type Tab = "dept" | "users" | "staff" | "questions" | "period";

export default function AdminClient({ depts, users, staff, cycle, meId, templates, staffPassword }: {
  depts: Dept[]; users: U[]; staff: S[]; cycle: Cycle; meId: string; templates: TemplateRec[]; staffPassword: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("dept");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [cred, setCred] = useState<Cred | null>(null);
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState("");
  const managers = users.filter((u) => u.role === "manager" && u.active);
  const label = (id: string) => deptPath(id, depts, " › ");
  const sortedDepts = [...depts].sort((a, b) => label(a.id).localeCompare(label(b.id)));

  async function call(body: Record<string, unknown>, okText = "Saved.") {
    const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg({ ok: false, t: j.error || "Something went wrong." }); window.scrollTo({ top: 0, behavior: "smooth" }); return false; }
    if (j.credentials) { setCred(j.credentials); setMsg(null); } else
    setMsg({ ok: true, t: j.added !== undefined ? `Added ${j.added} staff.${j.notes?.length ? " Notes: " + j.notes.slice(0, 5).join("; ") : ""}` : okText });
    router.refresh();
    return true;
  }
  const fd = (e: React.FormEvent<HTMLFormElement>) => Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
  const site = typeof window !== "undefined" ? window.location.origin : "";
  const slip = (c: Cred) => c.kind === "form" ? `Tomato Jos Performance Evaluation\nName: ${c.name}\nWebsite: ${site}/staff\nForm password: ${c.password}\n(You can change it on your form.)` : `Tomato Jos Performance Evaluation\nName: ${c.name}\nWebsite: ${site}/login\nUsername: ${c.username}\nPassword: ${c.password}`;
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } };

  const tabs: [Tab, string][] = [["dept", `Departments (${depts.length})`], ["users", `Managers (${managers.length})`], ["staff", `Staff (${staff.length})`], ["questions", `Questions (${templates.length})`], ["period", "Period & access"]];
  const mgrSelect = (def: string, onChange?: (v: string) => void, name?: string) => (
    <select name={name} defaultValue={def} aria-label="Manager" className="field" onChange={(e) => onChange?.(e.target.value)}>
      <option value="">No manager</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </select>);
  const deptSelect = (def: string, onChange?: (v: string) => void, name?: string, req?: boolean, none = "Choose department") => (
    <select name={name} defaultValue={def} required={req} aria-label="Department" className="field" onChange={(e) => onChange?.(e.target.value)}>
      <option value="">{none}</option>{sortedDepts.map((d) => <option key={d.id} value={d.id}>{label(d.id)}</option>)}
    </select>);
  const levelSelect = (def: string, onChange?: (v: string) => void, name?: string) => (
    <select name={name} defaultValue={def} aria-label="Level" className="field" onChange={(e) => onChange?.(e.target.value)}>
      {LEVELS.map((l) => <option key={l.v} value={l.v}>{l.label}</option>)}
    </select>);

  function upload(f: File) {
    Papa.parse<Record<string, string>>(f, { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
      complete: (res) => call({ op: "staff_import", rows: res.data }), error: () => setMsg({ ok: false, t: "Could not read that file." }) });
  }
  const shown = staff.filter((s) => s.full_name.toLowerCase().includes(q.toLowerCase()));
  const deptsOf = (uid: string) => depts.filter((d) => d.manager_id === uid).map((d) => label(d.id)).join(", ");

  return (
    <>
      <h1 className="h1 mb-4">HR Set-up</h1>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`btn ${tab === k ? "btn-primary" : ""}`} onClick={() => { setTab(k); setMsg(null); }}>{l}</button>)}
      </div>
      {msg && <div className={`banner flex items-center gap-2 ${msg.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-300 bg-red-50 text-red-800"}`} role="status">{msg.ok && <IconCheck width={16} height={16} />}{msg.t}</div>}
      {cred && (
        <div className="mb-4 rounded-2xl border-2 border-olive-500 bg-olive-50 p-5">
          <p className="font-semibold text-stone-900">{cred.kind === "form" ? `New form password ready. Give it to ${cred.name}; they can change it on their form.` : `Login ready. Give these details to ${cred.name}.`}</p>
          <div className="my-3 grid gap-2 rounded-xl bg-white p-4 font-mono text-sm sm:grid-cols-2">
            {cred.kind !== "form" && <div>Username<br /><b className="text-base">{cred.username}</b></div>}<div>Password<br /><b className="text-base">{cred.password}</b></div>
          </div>
          <div className="flex gap-2"><button className="btn btn-olive" onClick={() => copy(slip(cred))}>{copied ? "Copied" : "Copy login details"}</button><button className="btn" onClick={() => setCred(null)}>Close</button></div>
        </div>
      )}

      {tab === "dept" && (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">Departments and sub-departments</h2>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]" onSubmit={async (e) => { e.preventDefault(); const f = fd(e); const el = e.currentTarget; if (await call({ op: "dept_add", ...f }, "Department added.")) el.reset(); }}>
            <input name="name" className="field" placeholder="Department name" required aria-label="Department name" />
            {deptSelect("", undefined, "parent_id", false, "Top-level department")}
            {mgrSelect("", undefined, "manager_id")}
            <button className="btn btn-primary"><IconPlus width={16} height={16} /> Add</button>
          </form>
          <p className="text-sm text-stone-500">To create a <b>sub-department</b> (for example Quality Assurance under Processing), choose its parent in the second box. The manager becomes the default line manager for staff in that department.</p>
          <div className="overflow-x-auto"><table className="w-full min-w-[720px]">
            <thead><tr><th className="th">Department</th><th className="th">Sits under</th><th className="th">Manager</th><th className="th">Staff</th><th className="th"></th></tr></thead>
            <tbody>{sortedDepts.map((d) => (
              <tr key={d.id}>
                <td className="td font-semibold" style={{ paddingLeft: 12 + (label(d.id).split(" › ").length - 1) * 18 }}>{d.name}</td>
                <td className="td min-w-44"><select aria-label="Parent department" className="field" defaultValue={d.parent_id} onChange={(e) => call({ op: "dept_update", id: d.id, parent_id: e.target.value })}>
                  <option value="">Top level</option>{sortedDepts.filter((x) => x.id !== d.id).map((x) => <option key={x.id} value={x.id}>{label(x.id)}</option>)}</select></td>
                <td className="td min-w-44">{mgrSelect(d.manager_id, (v) => call({ op: "dept_update", id: d.id, manager_id: v, apply_to_staff: confirm("Also make this person the line manager of ALL staff currently in this department?") }))}</td>
                <td className="td">{staff.filter((s) => s.department_id === d.id).length}</td>
                <td className="td text-right"><button className="btn btn-danger !min-h-11" onClick={() => confirm(`Delete ${d.name}?`) && call({ op: "dept_delete", id: d.id }, "Deleted.")}>Delete</button></td></tr>
            ))}{depts.length === 0 && <tr><td colSpan={5} className="td text-stone-500">No departments yet.</td></tr>}</tbody>
          </table></div>
        </section>
      )}

      {tab === "users" && (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">Manager logins</h2>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const f = fd(e); const el = e.currentTarget; if (await call({ op: "user_add", ...f })) el.reset(); }}>
            <div><label className="label">Full name</label><input name="name" className="field" required /></div>
            <div><label className="label">Username</label><input name="username" className="field" required autoCapitalize="none" placeholder="e.g. j.okafor" /></div>
            <div><label className="label">Department they manage</label>{deptSelect("", undefined, "department_id")}</div>
            <div><label className="label">Password <span className="font-normal text-stone-600">(leave empty to auto-generate)</span></label><input name="password" className="field" /></div>
            <div><label className="label">Role</label><select name="role" className="field"><option value="manager">Manager / Supervisor (reviews a team)</option><option value="hr">HR admin</option></select></div>
            <div className="flex items-end"><button className="btn btn-primary w-full sm:w-auto"><IconPlus width={16} height={16} /> Create login</button></div>
          </form>
          <div className="overflow-x-auto"><table className="w-full min-w-[700px]">
            <thead><tr><th className="th">Name</th><th className="th">Department(s)</th><th className="th">Username</th><th className="th">Password</th><th className="th"></th></tr></thead>
            <tbody>{users.map((u) => (
              <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                <td className="td font-semibold">{u.name}<div className="text-xs font-normal text-stone-500">{u.role === "hr" ? "HR admin" : `Manager, ${staff.filter((s) => s.manager_id === u.id).length} staff`}</div></td>
                <td className="td">{deptsOf(u.id) || <span className="text-stone-600">—</span>}</td>
                <td className="td font-mono">{u.username}</td>
                <td className="td font-mono">{u.temp ? <span>{u.temp}</span> : <span className="font-sans text-xs text-stone-600">changed by user</span>}</td>
                <td className="td"><div className="flex flex-wrap justify-end gap-2">
                  {u.temp && <button className="btn !min-h-11" onClick={() => copy(slip({ name: u.name, username: u.username, password: u.temp }))}>Copy</button>}
                  <button className="btn !min-h-11" onClick={() => confirm(`Generate a NEW password for ${u.name}?`) && call({ op: "user_reset", id: u.id })}>New password</button>
                  {u.id !== meId && <button className="btn !min-h-11" onClick={() => call({ op: "user_update", id: u.id, active: !u.active }, u.active ? "Deactivated." : "Reactivated.")}>{u.active ? "Deactivate" : "Reactivate"}</button>}
                </div></td></tr>
            ))}</tbody>
          </table></div>
          <p className="text-xs text-stone-500">Passwords are shown here only until the manager changes their own password. Managers and supervisors who are themselves appraised should also be added under <b>Staff</b> with the level Manager or Supervisor.</p>
        </section>
      )}

      {tab === "staff" && (
        <div className="space-y-4">
          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Add a staff member</h2>
            {depts.length === 0 ? <div className="banner border-sky-200 bg-sky-50 text-sky-900">Create a department first.</div> : <StaffForm depts={sortedDepts} label={label} managers={managers} onSubmit={(f) => call({ op: "staff_add", ...f }, "Staff member added.")} />}
          </section>
          <section className="card">
            <h2 className="mb-1 text-lg font-semibold">Add many at once (CSV)</h2>
            <p className="mb-3 text-sm text-stone-500">Columns: <code className="rounded bg-stone-100 px-1">full_name, department, level, job_title, date_of_employment, manager_username</code>. For a sub-department write the full path, e.g. <code className="rounded bg-stone-100 px-1">Processing / Quality Assurance</code>. Level is staff, supervisor or manager. Missing departments are created. <a className="font-semibold text-stone-900 underline underline-offset-4" href={"data:text/csv;charset=utf-8," + encodeURIComponent("full_name,department,level,job_title,date_of_employment,manager_username\nAda Obi,Processing / Quality Assurance,staff,QA Analyst,2024-03-01,\nTunde Bello,Processing / Packaged Foods,supervisor,Line Supervisor,2023-11-15,\nHauwa Ibrahim,Human Resources,staff,HR Officer,2026-01-12,\n")} download="staff-template.csv">Download template</a></p>
            <input type="file" accept=".csv" aria-label="CSV file" className="field" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </section>
          <section className="card !p-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4"><h2 className="text-lg font-semibold">All staff</h2><input className="field !w-64" placeholder="Search…" aria-label="Search staff" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[760px]">
              <thead><tr><th className="th">Name</th><th className="th">Department</th><th className="th">Level</th><th className="th">Manager</th><th className="th"></th></tr></thead>
              <tbody>{shown.map((s) => (
                <tr key={s.id}><td className="td"><b>{s.full_name}</b><div className="text-xs text-stone-500">{s.job_title}</div></td>
                  <td className="td min-w-52">{deptSelect(s.department_id, (v) => call({ op: "staff_update", id: s.id, department_id: v }))}</td>
                  <td className="td min-w-36">{levelSelect(s.level, (v) => call({ op: "staff_update", id: s.id, level: v }))}</td>
                  <td className="td min-w-44">{mgrSelect(s.manager_id, (v) => call({ op: "staff_update", id: s.id, manager_id: v }))}</td>
                  <td className="td text-right"><button className="btn !min-h-11 mr-2" onClick={() => confirm(`Give ${s.full_name} a NEW form password? Their old one will stop working.`) && call({ op: "staff_pw_reset", id: s.id })}>Reset form password</button><button className="btn btn-danger !min-h-11" onClick={() => confirm(`Remove ${s.full_name}?`) && call({ op: "staff_update", id: s.id, active: false }, "Removed.")}>Remove</button></td></tr>
              ))}{shown.length === 0 && <tr><td colSpan={5} className="td text-stone-500">No staff.</td></tr>}</tbody>
            </table></div>
          </section>
        </div>
      )}

      {tab === "questions" && <QuestionSets templates={templates} depts={depts} staff={staff} call={call} />}

      {tab === "period" && (
        <div className="space-y-4">
          <section className="card space-y-3">
            <h2 className="text-lg font-semibold">Staff access password</h2>
            <p className="text-sm text-stone-500">Staff enter this shared password before they can see the staff form. Changing it signs everyone out of the staff form.</p>
            <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); call({ op: "staff_password", ...fd(e) }, "Staff password updated."); }}>
              <div className="min-w-64 flex-1"><label className="label">Current password</label><input name="password" className="field font-mono" defaultValue={staffPassword} key={staffPassword} /></div>
              <button className="btn btn-primary">Save password</button>
            </form>
          </section>
          <section className="card space-y-4">
            <h2 className="text-lg font-semibold">Current evaluation period</h2>
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); call({ op: "cycle_edit", id: cycle.id, ...fd(e) }); }}>
              <div><label className="label">Name</label><input name="name" className="field" defaultValue={cycle.name} /></div>
              <div><label className="label">Period shown on the form</label><input name="period" className="field" defaultValue={cycle.period} /></div>
              <div><button className="btn btn-primary">Save</button></div>
            </form>
            <div className="h-4" aria-hidden="true" />
            <h3 className="font-semibold">Start a new period</h3>
            <p className="text-sm text-stone-500">Everyone gets a fresh, empty form. Old forms are kept. <b>Download the PDF and Excel first.</b></p>
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (confirm("Start a new period? Everyone will get a new blank form.")) await call({ op: "cycle_new", ...fd(e) }, "New period started."); }}>
              <div><label className="label">Name</label><input name="name" className="field" placeholder="Annual Appraisal 2027" required /></div>
              <div><label className="label">Period</label><input name="period" className="field" placeholder="January – December 2027" required /></div>
              <div><button className="btn btn-danger">Start new period</button></div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

function StaffForm({ depts, label, managers, onSubmit }: { depts: Dept[]; label: (id: string) => string; managers: U[]; onSubmit: (f: Record<string, string>) => Promise<boolean> }) {
  const [dept, setDept] = useState(""); const [mgr, setMgr] = useState("");
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const el = e.currentTarget; const f = Object.fromEntries(new FormData(el)) as Record<string, string>; if (await onSubmit(f)) { el.reset(); setDept(""); setMgr(""); } }}>
      <div><label className="label">Full name</label><input name="full_name" className="field" required /></div>
      <div><label className="label">Department / sub-department</label>
        <select name="department_id" className="field" required value={dept} onChange={(e) => { setDept(e.target.value); setMgr(depts.find((d) => d.id === e.target.value)?.manager_id ?? ""); }}>
          <option value="">Choose department</option>{depts.map((d) => <option key={d.id} value={d.id}>{label(d.id)}</option>)}</select></div>
      <div><label className="label">Level (decides which questions they get)</label>
        <select name="level" className="field" defaultValue="staff">{LEVELS.map((l) => <option key={l.v} value={l.v}>{l.label}</option>)}</select></div>
      <div><label className="label">Job title</label><input name="job_title" className="field" /></div>
      <div><label className="label">Date of employment</label><input name="date_of_employment" type="date" className="field" /></div>
      <div><label className="label">Line manager</label>
        <select name="manager_id" className="field" value={mgr} onChange={(e) => setMgr(e.target.value)}><option value="">No manager</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
      <div className="flex items-end"><button className="btn btn-primary w-full sm:w-auto"><IconPlus width={16} height={16} /> Add staff member</button></div>
    </form>
  );
}
