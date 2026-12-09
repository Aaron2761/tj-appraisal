"use client";
import { useState } from "react";

/** The owner locks their form with a personal password (set after answering, required before submitting). */
export default function FormLockCard({ url, hasPassword, onChange }: { url: string; hasPassword: boolean; onChange: (has: boolean) => void }) {
  const [has, setHas] = useState(hasPassword);
  const [open, setOpen] = useState(!hasPassword);
  const [pw, setPw] = useState(""), [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 6) return setMsg({ ok: false, t: "The password must be at least 6 characters." });
    if (pw !== again) return setMsg({ ok: false, t: "The two passwords are not the same." });
    setBusy(true); setMsg(null);
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw, confirm: again }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, t: j.error || "Could not save the password." });
    setHas(true); setOpen(false); setPw(""); setAgain(""); onChange(true);
    setMsg({ ok: true, t: "Done. Your form is locked with your password." });
  }

  return (
    <div className="card mt-4" id="lock">
      <h3 className="mb-1 font-bold">{has ? "🔒 Your form is locked" : "Lock your form with a password"}</h3>
      <p className="text-sm text-stone-600">
        {has
          ? "Other staff cannot open your form. Only you (with your password), your line manager and HR can read it."
          : "Choose a password that only you know. Once it is set, other staff cannot open your form; only you, your line manager and HR can. You must set it before you can submit. Write it down: you will need it to open your form again."}
      </p>
      {msg && <p className={`mt-3 rounded-xl p-3 text-sm font-semibold ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`} role="alert">{msg.t}</p>}
      {open ? (
        <form onSubmit={save} className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">{has ? "New password" : "Choose a password"}
            <input type="password" className="field mt-1" autoComplete="new-password" minLength={6} maxLength={64} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" />
          </label>
          <label className="text-sm font-semibold">Type it again
            <input type="password" className="field mt-1" autoComplete="new-password" minLength={6} maxLength={64} value={again} onChange={(e) => setAgain(e.target.value)} />
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : has ? "Change password" : "Lock my form"}</button>
            {has && <button type="button" className="btn" onClick={() => { setOpen(false); setMsg(null); }}>Cancel</button>}
          </div>
        </form>
      ) : (
        <button type="button" className="btn mt-3" onClick={() => { setOpen(true); setMsg(null); }}>Change password</button>
      )}
    </div>
  );
}
