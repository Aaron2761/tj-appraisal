import type { Appraisal, Me, Staff } from "./types";

export type ActionDef = { action: string; label: string; variant?: "primary" | "danger"; confirm?: string };

/** What a logged-in manager / HR person may do on a form. */
export function reviewAccess(a: Appraisal, staff: Staff, me: Me) {
  const isHr = me.role === "hr";
  const isMgr = staff.manager_id === me.id;
  const canView = isHr || isMgr;
  const canEditMgr = canView && a.status === "submitted"; // HR may step in if a manager is unavailable
  const actions: ActionDef[] = [];
  if (canEditMgr)
    actions.push({ action: "complete_review", label: "Submit my review", variant: "primary", confirm: "Submit your review? It will go to HR for confirmation." });
  if (isHr && a.status === "reviewed")
    actions.push({ action: "hr_sign", label: "HR confirm (mark completed)", variant: "primary", confirm: "Confirm that the review has been completed?" });
  if (canView && a.status === "submitted")
    actions.push({ action: "return", label: "Return to staff", variant: "danger", confirm: "Unlock this form so the staff member can edit and re-submit?" });
  if (isHr && a.status === "reviewed")
    actions.push({ action: "return", label: "Return to manager", variant: "danger", confirm: "Send back to the manager for changes?" });
  if (isHr && a.status === "completed")
    actions.push({ action: "reopen", label: "Re-open", variant: "danger", confirm: "Re-open this completed appraisal?" });
  return { isHr, isMgr, canView, canEditMgr, actions };
}
