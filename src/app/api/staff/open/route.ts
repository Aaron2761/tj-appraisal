import { NextResponse } from "next/server";
import { openAppraisal } from "@/lib/service";
import { staffAllowed } from "@/lib/staffAccess";

export async function POST(req: Request) {
  if (!(await staffAllowed())) return NextResponse.json({ error: "Please enter the staff access password again." }, { status: 401 });
  const { staffId } = await req.json().catch(() => ({}));
  const id = await openAppraisal(String(staffId ?? ""));
  if (!id) return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
  return NextResponse.json({ id });
}
