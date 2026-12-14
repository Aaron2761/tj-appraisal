"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PadlockIcon } from "./LockIcons";
import PasswordInput from "./PasswordInput";

/** Shown instead of a form that its owner has locked. */
export default function UnlockForm({ id, name, back }: { id: string; name: string; back: string }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch(`/api/form/${id}/unlock`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || "Could not open the form.");
    router.refresh();
  }
  return (
    <div className="card mx-auto mt-8 max-w-md">
      <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-stone-200 text-stone-900"><PadlockIcon closed className="h-6 w-6" /></span><h1 className="text-xl font-semibold">This form is locked</h1></div>
      <p className="mt-2 text-sm text-stone-600">This is <b>{name}</b>’s form. Enter the form password that {name} set to open it.</p>
      {err && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800" role="alert">{err}</p>}
      <form onSubmit={go} className="mt-3 grid gap-3">
        <PasswordInput autoComplete="current-password" placeholder="Form password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        <button className="btn btn-primary" disabled={busy || !pw}>{busy ? "Checking…" : "Open my form"}</button>
      </form>
      <p className="mt-3 text-xs text-stone-500">Forgot it? Ask HR to give you a new form password.</p>
      <p className="mt-3"><Link className="text-sm font-semibold text-stone-900 underline underline-offset-4 hover:decoration-2" href={back}>← Back to names</Link></p>
    </div>
  );
}
