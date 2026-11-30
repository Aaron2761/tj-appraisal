import { allItems } from "./template";
import type { AppraisalRec, ManagerData, SelfData } from "./types";

const txt = (v: unknown, max = 8000) => (typeof v === "string" ? v.slice(0, max) : "");
const scoreMap = (v: any, ids: Set<string>) => {
  const o: Record<string, number> = {};
  if (v && typeof v === "object") for (const [k, n] of Object.entries(v)) if (ids.has(k) && [1, 2, 3, 4].includes(Number(n))) o[k] = Number(n);
  return o;
};
const remarkMap = (v: any, ids: Set<string>) => {
  const o: Record<string, string> = {};
  if (v && typeof v === "object") for (const [k, s] of Object.entries(v)) if (ids.has(k)) o[k] = txt(s, 1000);
  return o;
};
export const idsOf = (a: AppraisalRec) => new Set(allItems(a.template).map((i) => i.id));

export function cleanSelf(a: AppraisalRec, s: any): SelfData {
  const ids = idsOf(a);
  return { ...a.self, achievements: txt(s?.achievements), suggestions: txt(s?.suggestions), comments: txt(s?.comments),
    scores: scoreMap(s?.scores, ids), remarks: remarkMap(s?.remarks, ids) };
}
export function cleanManager(a: AppraisalRec, m: any): ManagerData {
  const ids = idsOf(a);
  const career = Array.isArray(m?.career) ? m.career.slice(0, 5).map((c: any) => ({ area: txt(c?.area, 300), training: txt(c?.training, 300), duration: txt(c?.duration, 100) })) : [];
  return { ...a.manager, comments: txt(m?.comments), scores: scoreMap(m?.scores, ids), remarks: remarkMap(m?.remarks, ids),
    final: [1, 2, 3, 4].includes(Number(m?.final)) ? Number(m?.final) : undefined, career };
}
/** Returns an error message, or null when the staff part is complete. */
export function checkSelfComplete(a: AppraisalRec, s: SelfData): string | null {
  if (!s.achievements?.trim()) return "Please complete Section A, question 1 (your achievements).";
  const missing = [...idsOf(a)].filter((k) => !s.scores?.[k]).length;
  return missing ? `Please give yourself a score for every row (${missing} still empty).` : null;
}
export function checkManagerComplete(a: AppraisalRec, m: ManagerData): string | null {
  const missing = [...idsOf(a)].filter((k) => !m.scores?.[k]).length;
  if (missing) return `Please score every row (${missing} still empty).`;
  if (!m.final) return "Please choose a Final Rating.";
  if (!m.comments?.trim()) return "Please add the manager's comments.";
  return null;
}
