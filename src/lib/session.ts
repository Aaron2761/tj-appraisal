import crypto from "crypto";
import { cookies } from "next/headers";
import { list, put, uid } from "./store";
import { seedQuestionSets } from "./seed";
import { seedQuestionSetsV2 } from "./seed2";
import type { Cycle, Me, User } from "./types";

const SECRET = process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-only-secret-change-me";
const COOKIE = "sid";
const DAYS = 7;

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(pw, salt, 32).toString("hex")}`;
}
export function checkPassword(pw: string, stored: string) {
  // also accept the password typed with stray spaces (e.g. "admin 123" for "admin123")
  return checkExact(pw, stored) || (/\s/.test(pw) && checkExact(pw.replace(/\s+/g, ""), stored));
}
function checkExact(pw: string, stored: string) {
  const [salt, h] = stored.split(":");
  if (!salt || !h) return false;
  const a = Buffer.from(crypto.scryptSync(pw, salt, 32).toString("hex"));
  const b = Buffer.from(h);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export const sign = (s: string) => crypto.createHmac("sha256", SECRET).update(s).digest("base64url");

export function generatePassword(len = 8) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from({ length: len }, () => abc[crypto.randomInt(abc.length)]).join("");
}

export async function startSession(userId: string) {
  const payload = Buffer.from(JSON.stringify({ u: userId, e: Date.now() + DAYS * 864e5 })).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400,
  });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

/** First run: create the HR admin login and the first evaluation period. */
let seeding: Promise<void> | null = null;
export function ensureSeed() {
  seeding ??= (async () => {
    const users = await list<User>("users");
    if (users.length === 0) {
      const id = uid();
      const u: User = {
        id, username: (process.env.ADMIN_USERNAME || "hr@tomatojos.net").toLowerCase(), name: "HR Admin", role: "hr", active: true,
        passHash: hashPassword(process.env.ADMIN_PASSWORD || "admin123"),
      };
      await put("users", id, u);
    }
    const cycles = await list<Cycle>("cycles");
    if (cycles.length === 0) {
      const y = new Date().getFullYear(), id = uid();
      await put("cycles", id, { id, name: `Annual Appraisal ${y}`, period: `January – December ${y}`, created_at: new Date().toISOString() } satisfies Cycle);
    }
    await seedQuestionSets();
    await seedQuestionSetsV2().catch((e) => console.error("Question set import failed (site keeps working):", e));
  })().catch((e) => { seeding = null; throw e; });
  return seeding;
}

export async function getMe(): Promise<Me | null> {
  await ensureSeed();
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [payload, sig] = v.split(".");
  if (!payload || !sig || sign(payload) !== sig) return null;
  try {
    const { u, e } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (Date.now() > e) return null;
    const user = (await list<User>("users")).find((x) => x.id === u);
    if (!user || !user.active) return null;
    return { id: user.id, username: user.username, name: user.name, role: user.role };
  } catch { return null; }
}
