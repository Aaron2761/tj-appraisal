import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getMe } from "@/lib/session";
import { getView } from "@/lib/service";
import { reviewAccess } from "@/lib/access";
import { IconArrowLeft } from "@/components/Icons";
import AppraisalForm from "@/components/AppraisalForm";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getMe();
  if (!me) redirect("/login");
  const v = await getView(id);
  if (!v) notFound();
  const acc = reviewAccess(v.a, v.staff, me);
  if (!acc.canView) notFound();
  return (
    <>
      <p className="mb-3"><Link className="inline-flex items-center gap-1 text-sm font-semibold text-stone-900 underline underline-offset-4 hover:decoration-2" href="/dashboard"><IconArrowLeft width={16} height={16} /> Back to dashboard</Link></p>
      <AppraisalForm key={v.a.updated_at} appraisal={v.a} period={v.a.period} canEditSelf={false} canEditMgr={acc.canEditMgr} showMgr
        isStaff={false} apiUrl={`/api/review/${id}`} pdfUrl={`/api/pdf/${id}`} actions={acc.actions} />
    </>
  );
}
