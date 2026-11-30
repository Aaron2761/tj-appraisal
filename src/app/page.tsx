import Link from "next/link";
import { getMe } from "@/lib/session";
import { COMPANY } from "@/lib/types";
import { IconArrowRight, IconBriefcase, IconUsers } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function Home() {
  const me = await getMe();
  return (
    <>
      <div className="mb-8 mt-4 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="mx-auto mb-3 h-28 w-auto" />
        <h1 className="h1">{COMPANY} Annual Performance Evaluation</h1>
        <p className="mt-2 text-stone-600">Select how you want to continue.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/staff" className="card flex flex-col gap-3 transition hover:border-tomato-500 hover:shadow-md">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-tomato-50 text-tomato-600"><IconUsers width={26} height={26} /></span>
          <h2 className="text-xl font-extrabold">Staff</h2>
          <p className="flex-1 text-sm text-stone-600">Complete your self-assessment: choose your department, select your name, answer the questions and submit.</p>
          <span className="btn btn-primary">Open staff form <IconArrowRight width={18} height={18} /></span>
        </Link>
        <Link href={me ? "/dashboard" : "/login"} className="card flex flex-col gap-3 transition hover:border-olive-500 hover:shadow-md">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-olive-50 text-olive-700"><IconBriefcase width={26} height={26} /></span>
          <h2 className="text-xl font-extrabold">Manager / HR</h2>
          <p className="flex-1 text-sm text-stone-600">{me ? `Signed in as ${me.name}.` : "Sign in with the username and password issued by HR."} Review your team&apos;s forms{me?.role === "hr" ? " and manage the appraisal process" : ""}.</p>
          <span className="btn btn-olive">{me ? "Open dashboard" : "Sign in"} <IconArrowRight width={18} height={18} /></span>
        </Link>
      </div>
    </>
  );
}
