import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { getMe } from "@/lib/session";
import { COMPANY } from "@/lib/types";

export const metadata: Metadata = {
  title: `${COMPANY} Performance Evaluation`,
  description: "Annual Employee Performance Evaluation",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe().catch(() => null);
  const nav = "inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100";
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <header className="border-b-[3px] border-tomato-600 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2">
            <Link href="/" className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt={`${COMPANY} logo`} width={208} height={320} className="h-12 w-auto sm:h-14" />
              <span className="leading-tight"><span className="block text-base font-extrabold text-stone-900">Performance Evaluation</span><span className="hidden text-xs text-stone-500 sm:block">Annual Employee Appraisal</span></span>
            </Link>
            <nav className="flex flex-wrap items-center gap-1">
              {!me && <Link className={nav} href="/staff">Staff form</Link>}
              {me ? (
                <>
                  <Link className={nav} href="/dashboard">{me.role === "hr" ? "Dashboard" : "My team"}</Link>
                  {me.role === "hr" && <Link className={nav} href="/admin">Set-up</Link>}
                  <Link className={nav} href="/account" title="Change password">Password</Link>
                  <span className="hidden px-2 text-xs text-stone-500 md:inline">{me.name}</span>
                  <form action="/api/logout" method="post"><button className="btn btn-sm">Sign out</button></form>
                </>
              ) : <Link className="btn btn-primary btn-sm" href="/login">Manager / HR login</Link>}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8"><div className="mx-auto max-w-4xl">{children}</div></main>
        <footer className="pb-8 text-center text-xs text-stone-500">© {new Date().getFullYear()} {COMPANY}</footer>
      </body>
    </html>
  );
}
