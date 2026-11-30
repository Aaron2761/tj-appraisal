import { notFound } from "next/navigation";
import Link from "next/link";
import { getView } from "@/lib/service";
import { requireStaffAccess } from "@/lib/staffAccess";
import { IconArrowLeft } from "@/components/Icons";
import AppraisalForm from "@/components/AppraisalForm";
import Steps from "@/components/Steps";
import type { ActionDef } from "@/lib/access";

export const dynamic = "force-dynamic";

// Public staff page. Manager scores are never sent to this page.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaffAccess(`/form/${id}`);
  const v = await getView(id);
  if (!v) notFound();
  const a = { ...v.a, manager: {}, hr: {} };
  const draft = a.status === "draft";
  const actions: ActionDef[] = draft
    ? [{ action: "submit", label: "Submit my form", variant: "primary", confirm: "Submit your form to your manager? You will not be able to change it afterwards." }]
    : [];
  return (
    <>
      <Steps current={draft ? 3 : 4} />
      <p className="mb-3"><Link className="inline-flex items-center gap-1 text-sm font-semibold text-tomato-700 hover:underline" href={`/staff/${v.staff.department_id}`}><IconArrowLeft width={16} height={16} /> Back to names</Link></p>
      <AppraisalForm key={a.updated_at} appraisal={a} period={a.period} canEditSelf={draft} canEditMgr={false} showMgr={false}
        isStaff apiUrl={`/api/form/${a.id}`} pdfUrl={`/api/pdf/${a.id}`} actions={actions} />
    </>
  );
}
