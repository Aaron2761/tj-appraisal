import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { get } from "./store";
import { getMe } from "./session";

const COOKIE = "staffok";
const SECRET = process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-only-secret-change-me";
export const DEFAULT_STAFF_PASSWORD = process.env.STAFF_PASSWORD || "TJstaff@2026";

/** The shared password staff use to enter the staff form (HR can change it in Set-up). */
export async function getStaffPassword(): Promise<string> {
  const s = await get<{ id: string; value: string }>("settings", "staff_password");
  return s?.value || DEFAULT_STAFF_PASSWORD;
}
// the cookie is tied to the current password, so changing the password signs everyone out
const token = (pw: string) => crypto.createHmac("sha256", SECRET).update("staff-access:" + pw).digest("base64url");

export function samePassword(a: string, b: string) {
  const x = crypto.createHash("sha256").update(a).digest(), y = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(x, y);
}
export async function grantStaffAccess() {
  (await cookies()).set(COOKIE, token(await getStaffPassword()), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 7 * 86400,
  });
}
export async function hasStaffAccess(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const want = token(await getStaffPassword());
  return v.length === want.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(want));
}
/** For pages: send people without access to the staff password screen. Signed-in managers/HR may pass. */
export async function requireStaffAccess(next: string) {
  if (await hasStaffAccess()) return;
  if (await getMe()) return;
  redirect(`/staff-login?next=${encodeURIComponent(next)}`);
}
/** For APIs. */
export async function staffAllowed() { return (await hasStaffAccess()) || !!(await getMe()); }
