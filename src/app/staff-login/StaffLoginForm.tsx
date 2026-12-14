"use client";
import { useState } from "react";
import { IconLock } from "@/components/Icons";
import { IconClipboard } from "@/components/Icons";
import PasswordInput from "@/components/PasswordInput";

export default function StaffLoginForm({ title, period, next }: { title: string; period: string; next: string }) {
  const [password, setP] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/staff-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    if (!r.ok) { setBusy(false); return setErr((await r.json().catch(() => ({}))).error || "Could not sign in."); }
    window.location.href = next;
  }
  return (
    <div className="card mx-auto mt-6 max-w-md">
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-sea-100 text-sea-800"><IconLock width={24} height={24} /></span>
      <h1 className="h1 mb-1">{title}</h1>
      <p className="mb-4 text-sm text-stone-500">{period}. Enter the staff access password provided by HR to continue.</p>
      {err && <div className="banner border-red-300 bg-red-50 text-red-800" role="alert">{err}</div>}
      <form onSubmit={go} className="space-y-4">
        <div><label className="label" htmlFor="sp">Staff access password</label><PasswordInput id="sp" autoComplete="off" required autoFocus value={password} onChange={(e) => setP(e.target.value)} /></div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Checking…" : <><IconClipboard width={20} height={20} /> Open the staff form</>}</button>
      </form>
      <p className="mt-4 text-xs text-stone-500">Managers and HR: <a className="font-semibold text-stone-900 underline underline-offset-4" href="/login">sign in here</a>.</p>
    </div>
  );
}
