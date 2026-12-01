export type Item = { id: string; label: string };
export type Group = { title: string; items: Item[] };
export type Template = { indicators: Group[]; competencies: Group[] };
export type Career = { area: string; training: string; duration: string };

export type SelfData = {
  achievements?: string; suggestions?: string;
  scores?: Record<string, number>; remarks?: Record<string, string>;
  comments?: string; signedName?: string; signedAt?: string; signature?: string;
};
export type ManagerData = {
  scores?: Record<string, number>; remarks?: Record<string, string>;
  comments?: string; final?: number; career?: Career[]; signedName?: string; signedAt?: string; signature?: string;
};
export type HrData = { signedName?: string; signedAt?: string; signature?: string };
export type Status = "draft" | "submitted" | "reviewed" | "completed";

/* stored records */
export type User = { id: string; username: string; name: string; role: "hr" | "manager"; passHash: string; active: boolean; tempPassword?: string };
export type Level = "staff" | "supervisor" | "manager";
export const LEVELS: { v: Level; label: string }[] = [
  { v: "staff", label: "Staff" }, { v: "supervisor", label: "Supervisor" }, { v: "manager", label: "Manager" },
];
export const levelLabel = (l?: string) => LEVELS.find((x) => x.v === l)?.label ?? "Staff";
export type Department = { id: string; name: string; parent_id?: string | null; manager_id?: string | null };
/** A set of questions. Applies to a department (and its sub-departments) and a level; null/"all" = everyone. */
export type TemplateRec = { id: string; name: string; body: string; department_id: string | null; level: "all" | Level };
export type Staff = { id: string; full_name: string; level?: Level; department_id: string | null; job_title: string; date_of_employment: string; manager_id: string | null; active: boolean };
export type Cycle = { id: string; name: string; period: string; created_at: string };
export type AppraisalRec = {
  id: string; cycle_id: string; staff_id: string; template: Template; status: Status;
  self: SelfData; manager: ManagerData; hr: HrData;
  submitted_at: string | null; reviewed_at: string | null; completed_at: string | null; updated_at: string;
};
/* what the pages work with: the record + who it belongs to */
export type Appraisal = AppraisalRec & {
  employee_name: string; department: string; job_title: string; date_of_employment: string;
  manager_name: string; period: string;
};

export type Me = { id: string; username: string; name: string; role: "hr" | "manager" };

export const SCALE = [
  { v: 1, label: "Exceeds Expectation" },
  { v: 2, label: "Meets Expectation" },
  { v: 3, label: "Satisfactory" },
  { v: 4, label: "Must Improve" },
] as const;
export const scoreLabel = (v?: number | null) => SCALE.find((s) => s.v === v)?.label ?? "";

export const STATUS_LABEL: Record<Status | "none", string> = {
  none: "Not started",
  draft: "In progress (staff)",
  submitted: "Awaiting manager",
  reviewed: "Awaiting HR confirmation",
  completed: "Completed",
};
export const COMPANY = process.env.NEXT_PUBLIC_COMPANY_NAME || "Tomato Jos";
