import "./globals.css";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Newsreader } from "next/font/google";
import Link from "next/link";
import { getMe } from "@/lib/session";
import { COMPANY } from "@/lib/types";
import { IconClipboard, IconDashboard, IconKey, IconLogIn, IconLogOut, IconSliders, IconUsers } from "@/components/Icons";

// Type: Newsreader (an editorial serif made for reading long forms) for headings, IBM Plex Sans (plain, built for
// forms and tables) for everything else. Both are self-hosted by Next.js, preloaded, with font-display: swap.
const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });
const display = Newsreader({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: `${COMPANY} Performance Evaluation`,
  description: "Fill in, review and confirm the annual employee performance evaluation.",
};
export const viewport: Viewport = { themeColor: "#f3f6f9" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe().catch(() => null);
  const nav = "inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-base font-semibold text-stone-800 transition-colors duration-150 hover:bg-stone-100";
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-screen">
        <header className="bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2">
            <Link href="/" className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt={`${COMPANY} logo`} width={208} height={320} className="h-11 w-auto sm:h-14" />
              <span className="font-serif text-lg font-semibold leading-tight text-stone-900 sm:text-xl">Performance Evaluation</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
              {!me && <Link className={nav} href="/staff"><IconClipboard width={20} height={20} /> Staff form</Link>}
              {me ? (
                <>
                  <Link className={nav} href="/dashboard">{me.role === "hr" ? <IconDashboard width={20} height={20} /> : <IconUsers width={20} height={20} />} {me.role === "hr" ? "Dashboard" : "My team"}</Link>
                  {me.role === "hr" && <Link className={nav} href="/admin"><IconSliders width={20} height={20} /> Set-up</Link>}
                  <Link className={nav} href="/account"><IconKey width={20} height={20} /> Password</Link>
                  <span className="hidden px-2 text-sm text-stone-600 md:inline">{me.name}</span>
                  <form action="/api/logout" method="post"><button className="btn !px-3"><IconLogOut width={20} height={20} /> Sign out</button></form>
                </>
              ) : <Link className="btn !px-3" href="/login"><IconLogIn width={20} height={20} /> Manager or HR sign-in</Link>}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8"><div className="mx-auto max-w-4xl">{children}</div></main>
        <footer className="px-4 pb-10 text-center text-sm text-stone-600">© {new Date().getFullYear()} {COMPANY}</footer>
      </body>
    </html>
  );
}
