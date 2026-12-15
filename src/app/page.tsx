import Link from "next/link";
import { getMe } from "@/lib/session";
import { COMPANY } from "@/lib/types";
import { IconCheckCircle, IconClipboard, IconUsers } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function Home() {
  let me = null as Awaited<ReturnType<typeof getMe>>;
  let problem = "";
  try { me = await getMe(); } catch (e) { problem = (e as Error).message || "Unknown error"; }
  if (problem) {
    return (
      <div className="card mx-auto mt-8 max-w-xl border-red-300 bg-red-50 text-red-900">
        <h1 className="text-lg font-extrabold">The site cannot reach its database</h1>
        <p className="mt-2 text-sm">{problem}</p>
        <p className="mt-3 text-sm">Open <a className="font-bold underline" href="/api/health">/api/health</a> to see exactly what to fix (missing Supabase keys, or the table not created).</p>
      </div>
    );
  }
  return (
    <>
      <section className="card !p-0 overflow-hidden">
        <div className="grid items-center gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
          <div>
            <h1 className="h1 !text-3xl sm:!text-4xl">Welcome to the {COMPANY} annual performance evaluation</h1>
            <p className="mt-3 max-w-[58ch] text-stone-600">
              Fill in your self-assessment, lock it with a password only you know, and send it to your line manager. They add their review, and HR confirms it.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Link href="/staff" className="btn btn-primary">Open my form</Link>
              <span className="text-sm text-stone-500">
                {me ? <>Signed in as {me.name}. <Link className="font-semibold text-tomato-700 hover:underline" href="/dashboard">Go to your dashboard</Link></> : "Managers and HR: sign in at the top right of the page."}
              </span>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" width={208} height={320} className="hidden h-44 w-auto sm:block" />
        </div>
      </section>

      <section className="mt-8" aria-labelledby="how">
        <h2 id="how" className="mb-3 text-lg font-bold text-stone-900">How it works</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          <li className="card flex gap-3 !p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-tomato-50 text-tomato-600"><IconClipboard width={22} height={22} /></span>
            <span><b className="block text-stone-900">Fill in your form</b><span className="text-sm text-stone-600">Choose your department and name, answer each question, sign, and lock it with your own password.</span></span>
          </li>
          <li className="card flex gap-3 !p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-olive-50 text-olive-700"><IconUsers width={22} height={22} /></span>
            <span><b className="block text-stone-900">Your manager reviews it</b><span className="text-sm text-stone-600">Your line manager reads your answers and adds their own ratings and comments.</span></span>
          </li>
          <li className="card flex gap-3 !p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-tomato-50 text-tomato-600"><IconCheckCircle width={22} height={22} /></span>
            <span><b className="block text-stone-900">HR confirms, you get a copy</b><span className="text-sm text-stone-600">When HR has confirmed it, you can read the full review and download a PDF.</span></span>
          </li>
        </ol>
      </section>
    </>
  );
}
