import { NextResponse } from "next/server";
import { del, get, list, put, uid } from "@/lib/store";
import { generatePassword, getMe, hashPassword } from "@/lib/session";
import { setFormPassword } from "@/lib/formLock";
import { parseTemplate, templateError, deptChain } from "@/lib/template";
import type { AppraisalRec, Cycle, Department, Level, Staff, TemplateRec, User } from "@/lib/types";

const LEVELS = ["staff", "supervisor", "manager"];
const lvl = (v: unknown): Level => (LEVELS.includes(String(v)) ? (String(v) as Level) : "staff");

const s = (v: unknown) => String(v ?? "").trim();
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const me = await getMe();
  if (!me) return bad("Please sign in again.", 401);
  if (me.role !== "hr") return bad("HR only.", 403);
  const b = await req.json().catch(() => ({}));

  switch (b.op) {
    /* ---- departments (and sub-departments) ---- */
    case "dept_add": {
      const name = s(b.name); if (!name) return bad("Enter a department name.");
      const all = await list<Department>("departments");
      const parent = s(b.parent_id) || null;
      if (all.some((d) => d.name.toLowerCase() === name.toLowerCase() && (d.parent_id ?? null) === parent)) return bad("That department already exists here.");
      const d: Department = { id: uid(), name, parent_id: parent, manager_id: s(b.manager_id) || null };
      await put("departments", d.id, d); return NextResponse.json({ ok: true });
    }
    case "dept_update": {
      const all = await list<Department>("departments");
      const d = all.find((x) => x.id === s(b.id)); if (!d) return bad("Not found.", 404);
      const next = { ...d, name: s(b.name) || d.name, manager_id: b.manager_id === undefined ? d.manager_id ?? null : s(b.manager_id) || null };
      if (b.parent_id !== undefined) {
        const parent = s(b.parent_id) || null;
        if (parent && (parent === d.id || deptChain(parent, all).includes(d.id))) return bad("A department can't be placed under itself.");
        next.parent_id = parent;
      }
      await put("departments", d.id, next);
      if (b.apply_to_staff) for (const st of await list<Staff>("staff")) if (st.department_id === d.id) await put("staff", st.id, { ...st, manager_id: next.manager_id });
      return NextResponse.json({ ok: true });
    }
    case "dept_delete": {
      const id = s(b.id);
      if ((await list<Department>("departments")).some((d) => d.parent_id === id)) return bad("Move or delete its sub-departments first.");
      if ((await list<Staff>("staff")).some((x) => x.department_id === id && x.active)) return bad("Move or remove the staff in this department first.");
      if ((await list<TemplateRec>("templates")).some((t) => t.department_id === id)) return bad("A question set is assigned to this department. Delete or reassign it first (Questions tab).");
      await del("departments", id); return NextResponse.json({ ok: true });
    }
    /* ---- manager / HR logins ---- */
    case "user_add": {
      const username = s(b.username).toLowerCase(), name = s(b.name);
      const pw = s(b.password) || generatePassword();
      if (!name || !username) return bad("Enter a name and a username.");
      if (!/^[a-z0-9._@-]{3,}$/.test(username)) return bad("Username: at least 3 letters/numbers, no spaces (e.g. j.okafor or name@company.com).");
      if (pw.length < 6) return bad("Password must be at least 6 characters.");
      if ((await list<User>("users")).some((u) => u.username === username)) return bad("That username is taken.");
      const u: User = { id: uid(), username, name, role: b.role === "hr" ? "hr" : "manager", passHash: hashPassword(pw), active: true, tempPassword: pw };
      await put("users", u.id, u);
      if (u.role === "manager" && s(b.department_id)) {
        const d = await get<Department>("departments", s(b.department_id));
        if (d) {
          await put("departments", d.id, { ...d, manager_id: u.id });
          for (const st of await list<Staff>("staff")) if (st.department_id === d.id && !st.manager_id) await put("staff", st.id, { ...st, manager_id: u.id });
        }
      }
      return NextResponse.json({ ok: true, credentials: { name, username, password: pw } });
    }
    case "user_reset": {
      const u = await get<User>("users", s(b.id)); if (!u) return bad("Not found.", 404);
      const pw = s(b.password) || generatePassword();
      if (pw.length < 6) return bad("Password must be at least 6 characters.");
      await put("users", u.id, { ...u, passHash: hashPassword(pw), tempPassword: pw });
      return NextResponse.json({ ok: true, credentials: { name: u.name, username: u.username, password: pw } });
    }
    case "user_update": {
      const u = await get<User>("users", s(b.id)); if (!u) return bad("Not found.", 404);
      if (u.id === me.id && b.active === false) return bad("You can't deactivate yourself.");
      const next = { ...u };
      if (b.name) next.name = s(b.name);
      if (typeof b.active === "boolean") next.active = b.active;
      await put("users", u.id, next); return NextResponse.json({ ok: true });
    }
    /* ---- staff ---- */
    case "staff_add": {
      const name = s(b.full_name); if (!name) return bad("Enter the staff member's full name.");
      if (!s(b.department_id)) return bad("Choose a department.");
      const dep = await get<Department>("departments", s(b.department_id));
      const st: Staff = { id: uid(), full_name: name, level: lvl(b.level), department_id: s(b.department_id), job_title: s(b.job_title), date_of_employment: s(b.date_of_employment), manager_id: s(b.manager_id) || dep?.manager_id || null, active: true };
      await put("staff", st.id, st); return NextResponse.json({ ok: true });
    }
    case "staff_update": {
      const st = await get<Staff>("staff", s(b.id)); if (!st) return bad("Not found.", 404);
      if (b.full_name !== undefined && !s(b.full_name)) return bad("The name cannot be empty.");
      const next = { ...st };
      for (const k of ["full_name", "job_title", "date_of_employment"] as const) if (b[k] !== undefined) next[k] = s(b[k]);
      if (b.department_id !== undefined) {
        next.department_id = s(b.department_id) || null;
        if (b.manager_id === undefined && next.department_id) next.manager_id = (await get<Department>("departments", next.department_id))?.manager_id ?? next.manager_id;
      }
      if (b.manager_id !== undefined) next.manager_id = s(b.manager_id) || null;
      if (b.level !== undefined) next.level = lvl(b.level);
      if (typeof b.active === "boolean") next.active = b.active;
      await put("staff", st.id, next); return NextResponse.json({ ok: true });
    }
    case "staff_pw_reset": {
      const st = await get<Staff>("staff", s(b.id)); if (!st) return bad("Not found.", 404);
      const pw = generatePassword();
      await setFormPassword(st.id, pw);
      return NextResponse.json({ ok: true, credentials: { name: st.full_name, username: "", password: pw, kind: "form" } });
    }
    case "staff_import": {
      // rows: full_name, department (or "Processing / Quality Assurance"), job_title, level, date_of_employment, manager_username
      const rows: any[] = Array.isArray(b.rows) ? b.rows : [];
      const depts = await list<Department>("departments"), users = await list<User>("users");
      const umap = new Map(users.map((u) => [u.username, u]));
      const findDept = async (path: string) => {
        let parent: string | null = null; let cur: Department | undefined;
        for (const part of path.split(/\s*[\/>»]\s*/).map((x) => x.trim()).filter(Boolean)) {
          cur = depts.find((d) => d.name.toLowerCase() === part.toLowerCase() && (d.parent_id ?? null) === parent)
            ?? (parent === null ? depts.find((d) => d.name.toLowerCase() === part.toLowerCase()) : undefined);
          if (!cur) { cur = { id: uid(), name: part, parent_id: parent, manager_id: null }; await put("departments", cur.id, cur); depts.push(cur); }
          parent = cur.id;
        }
        return cur;
      };
      let added = 0; const notes: string[] = [];
      for (const [i, r] of rows.entries()) {
        const name = s(r.full_name), dn = s(r.department);
        if (!name || !dn) { notes.push(`Row ${i + 2}: needs full_name and department`); continue; }
        const d = await findDept(dn); if (!d) continue;
        const mu = s(r.manager_username).toLowerCase();
        const mgr = mu ? umap.get(mu) : d.manager_id ? users.find((u) => u.id === d.manager_id) : undefined;
        if (mu && !mgr) notes.push(`Row ${i + 2}: manager "${mu}" not found (left blank)`);
        const st: Staff = { id: uid(), full_name: name, level: lvl(s(r.level).toLowerCase()), department_id: d.id, job_title: s(r.job_title), date_of_employment: s(r.date_of_employment), manager_id: mgr?.id ?? null, active: true };
        await put("staff", st.id, st); added++;
      }
      return NextResponse.json({ ok: true, added, notes });
    }
    /* ---- question sets ---- */
    case "template_save": {
      const name = s(b.name); if (!name) return bad("Give the question set a name.");
      const bad2 = templateError(parseTemplate(s(b.body))); if (bad2) return bad(bad2);
      const level = ["all", ...LEVELS].includes(s(b.level)) ? (s(b.level) as TemplateRec["level"]) : "all";
      const dept = s(b.department_id) || null;
      const all = await list<TemplateRec>("templates");
      if (all.some((t) => t.id !== s(b.id) && (t.department_id ?? null) === dept && t.level === level))
        return bad("There is already a question set for that department and level. Edit that one instead.");
      const rec: TemplateRec = { id: s(b.id) || uid(), name, body: s(b.body), department_id: dept, level };
      await put("templates", rec.id, rec); return NextResponse.json({ ok: true });
    }
    case "template_delete": {
      const t = await get<TemplateRec>("templates", s(b.id)); if (!t) return bad("Not found.", 404);
      await del("templates", t.id); return NextResponse.json({ ok: true });
    }
    /* ---- shared staff password ---- */
    case "staff_password": {
      const pw = s(b.password);
      if (pw.length < 6) return bad("The staff password must be at least 6 characters.");
      await put("settings", "staff_password", { id: "staff_password", value: pw });
      return NextResponse.json({ ok: true });
    }
    /* ---- evaluation period ---- */
    case "cycle_new": {
      const name = s(b.name), period = s(b.period); if (!name || !period) return bad("Enter a name and period.");
      const c: Cycle = { id: uid(), name, period, created_at: new Date().toISOString() };
      await put("cycles", c.id, c); return NextResponse.json({ ok: true });
    }
    case "cycle_edit": {
      const c = await get<Cycle>("cycles", s(b.id)); if (!c) return bad("Not found.", 404);
      await put("cycles", c.id, { ...c, name: s(b.name) || c.name, period: s(b.period) || c.period }); return NextResponse.json({ ok: true });
    }
    case "appraisal_delete": {
      const a = await get<AppraisalRec>("appraisals", s(b.id)); if (!a) return bad("Not found.", 404);
      await del("appraisals", a.id); return NextResponse.json({ ok: true });
    }
  }
  return bad("Unknown request.");
}
