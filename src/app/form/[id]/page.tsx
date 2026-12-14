import { notFound } from "next/navigation";
import Link from "next/link";
import { getView } from "@/lib/service";
import { requireStaffAccess } from "@/lib/staffAccess";
import { formGate, hasFormPassword } from "@/lib/formLock";
import UnlockForm from "@/components/UnlockForm";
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
  const back = `/staff/${v.staff.department_id}`;
  // The owner's form is protected by their personal password; HR and the appointed manager may read it.
  const gate = await formGate(v.a, v.staff, true);
  if (gate === "password") return <UnlockForm id={id} name={v.staff.full_name} back={back} />;
  if (gate === "locked") return (
    <div className="card mx-auto mt-8 max-w-md">
      <h1 className="text-xl font-semibold">This form is locked</h1>
      <p className="mt-2 text-sm text-stone-600">Please ask HR to give you a form password, then come back and open it with that password.</p>
      <p className="mt-3"><Link className="text-sm font-semibold text-stone-900 underline underline-offset-4 hover:decoration-2" href={back}>← Back to names</Link></p>
    </div>
  );
  const owner = gate === "ok";
  const hasPw = owner ? await hasFormPassword(v.a.staff_id) : true;
  // The manager's review is hidden from staff until HR has completed it. After that, staff see the whole completed form.
  const done = v.a.status === "completed";
  const a = done ? v.a : { ...v.a, manager: {}, hr: {} };
  const draft = a.status === "draft";
  const actions: ActionDef[] = draft && owner
    ? [{ action: "submit", label: "Submit my form", variant: "primary", confirm: "Submit your form to your manager? You will not be able to change it afterwards." }]
    : [];
  return (
    <>
      <Steps current={draft ? 3 : 4} />
      <p className="mb-3"><Link className="inline-flex items-center gap-1 text-sm font-semibold text-stone-900 underline underline-offset-4 hover:decoration-2" href={back}><IconArrowLeft width={16} height={16} /> Back to names</Link></p>
      <AppraisalForm key={a.updated_at} appraisal={a} period={a.period} canEditSelf={draft && owner} canEditMgr={false} showMgr={done}
        isStaff apiUrl={`/api/form/${a.id}`} pdfUrl={`/api/pdf/${a.id}`} actions={actions}
        lock={owner && draft ? { hasPassword: hasPw, url: `/api/form/${a.id}/password` } : undefined} />
    </>
  );
}
