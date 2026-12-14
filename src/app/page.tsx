import Link from "next/link";
import { getMe } from "@/lib/session";
import { COMPANY } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  let me = null as Awaited<ReturnType<typeof getMe>>;
  let problem = "";
  try { me = await getMe(); } catch (e) { problem = (e as Error).message || "Unknown error"; }
  if (problem) {
    return (
      <div className="card mx-auto mt-8 max-w-xl border-red-300 bg-red-50 text-red-900">
        <h1 className="text-lg font-semibold">The site cannot reach its database</h1>
        <p className="mt-2 text-sm">{problem}</p>
        <p className="mt-3 text-sm">Open <a className="font-semibold underline" href="/api/health">/api/health</a> to see exactly what to fix (missing Supabase keys, or the table not created).</p>
      </div>
    );
  }
  return (
    <>
      <section className="grid items-center gap-8 pt-2 sm:grid-cols-[1fr_auto]">
        <div>
          <h1 className="h1 max-w-[16ch] !text-4xl sm:!text-5xl">{COMPANY} annual performance evaluation</h1>
          <p className="mt-5 max-w-[52ch] text-stone-700">
            Fill in your <span className="pen">self-assessment</span>, lock it with a password only you know, and send it to your line manager. They add their review, and HR confirms it.
          </p>
          <div className="mt-7"><Link href="/staff" className="btn btn-primary">Open my form</Link></div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" width={208} height={320} className="hidden h-52 w-auto sm:block" />
      </section>

      <section className="mt-14 max-w-xl rounded-2xl bg-white p-6">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">Managers and HR</h2>
        <p className="mt-2 text-stone-700">
          {me ? `You are signed in as ${me.name}. Review your team's forms${me.role === "hr" ? " and manage the appraisal process" : ""}.` : "Sign in with the username and password HR gave you to review your team's forms."}
        </p>
        <div className="mt-5"><Link href={me ? "/dashboard" : "/login"} className="btn btn-olive">{me ? "Open dashboard" : "Sign in as manager or HR"}</Link></div>
      </section>
    </>
  );
}
