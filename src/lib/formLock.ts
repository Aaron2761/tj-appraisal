import { cookies } from "next/headers";
import { get, put } from "./store";
import { checkPassword, getMe, hashPassword, sign } from "./session";
import { reviewAccess } from "./access";
import type { Appraisal, Staff } from "./types";

/**
 * Personal form password: each staff member locks their own form.
 * Stored in "settings" as formpw-<staffId> (never on the staff record, so it can't leak or be wiped by edits).
 */
const COOKIE = "formok";
const HOURS = 8;
type Rec = { id: string; value: string; fails?: number; until?: number };
const key = (staffId: string) => `formpw-${staffId}`;
const getRec = (staffId: string) => get<Rec>("settings", key(staffId));

export async function hasFormPassword(staffId: string) { return !!(await getRec(staffId))?.value; }

export async function setFormPassword(staffId: string, pw: string) {
  await put("settings", key(staffId), { id: key(staffId), value: hashPassword(pw), fails: 0, until: 0 } satisfies Rec);
}

async function unlockedIds(): Promise<Record<string, number>> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return {};
  const [payload, sig] = v.split(".");
  if (!payload || !sig || sign("formok:" + payload) !== sig) return {};
  try {
    const o = JSON.parse(Buffer.from(payload, "base64url").toString()) as Record<string, number>;
    const now = Date.now();
    return Object.fromEntries(Object.entries(o).filter(([, e]) => typeof e === "number" && e > now));
  } catch { return {}; }
}
/** Only call from API routes (cookies cannot be set while rendering a page). */
export async function grantUnlock(staffId: string) {
  const o = await unlockedIds();
  o[staffId] = Date.now() + HOURS * 3600e3;
  const keep = Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 20));
  const payload = Buffer.from(JSON.stringify(keep)).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign("formok:" + payload)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: HOURS * 3600,
  });
}

/** Check a typed password. Five wrong tries lock the form for 15 minutes. */
export async function tryUnlock(staffId: string, pw: string): Promise<"ok" | "wrong" | "wait" | "none"> {
  const rec = await getRec(staffId);
  if (!rec?.value) return "none";
  if ((rec.until ?? 0) > Date.now()) return "wait";
  if (pw && checkPassword(pw, rec.value)) {
    if (rec.fails) await put("settings", rec.id, { ...rec, fails: 0, until: 0 });
    await grantUnlock(staffId);
    return "ok";
  }
  const fails = (rec.fails ?? 0) + 1;
  await put("settings", rec.id, { ...rec, fails: fails >= 5 ? 0 : fails, until: fails >= 5 ? Date.now() + 15 * 60e3 : 0 });
  return fails >= 5 ? "wait" : "wrong";
}

/**
 * Who may open this staff member's form?
 *  "reviewer"  HR or the person's appointed manager (signed in) - read access
 *  "ok"        the owner: unlocked with their password, or still a new draft with no password yet
 *  "password"  a password is set and has not been entered
 *  "locked"    submitted without a password (older form): HR must reset it
 * Pass allowReviewer=false for anything that changes the form.
 */
export async function formGate(a: Pick<Appraisal, "staff_id" | "status">, staff: Staff, allowReviewer: boolean): Promise<"ok" | "reviewer" | "password" | "locked"> {
  if (allowReviewer) {
    const me = await getMe();
    if (me && reviewAccess(a as Appraisal, staff, me).canView) return "reviewer";
  }
  const rec = await getRec(a.staff_id);
  if (rec?.value) return (await unlockedIds())[a.staff_id] ? "ok" : "password";
  return a.status === "draft" ? "ok" : "locked";
}
