"use client";
import { useState } from "react";
import { PadlockIcon } from "./LockIcons";
import SlideToLock from "./SlideToLock";
import PasswordInput from "./PasswordInput";

/** The owner locks their form with a personal password: choose it, then slide to lock. */
export default function FormLockCard({ url, hasPassword, onChange }: { url: string; hasPassword: boolean; onChange: (has: boolean) => void }) {
  const [has, setHas] = useState(hasPassword);
  const [open, setOpen] = useState(!hasPassword);
  const [pw, setPw] = useState(""), [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [round, setRound] = useState(0); // remounts the slider after a failed try

  async function save(): Promise<boolean> {
    if (pw.length < 6) { setMsg({ ok: false, t: "The password must be at least 6 characters." }); return false; }
    if (pw !== again) { setMsg({ ok: false, t: "The two passwords are not the same." }); return false; }
    setMsg(null);
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw, confirm: again }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg({ ok: false, t: j.error || "Could not save the password." }); return false; }
    onChange(true); // submitting is allowed straight away
    setTimeout(() => { setHas(true); setOpen(false); setPw(""); setAgain(""); setRound((n) => n + 1); setMsg({ ok: true, t: "Done. Your form is locked with your password." }); }, 700);
    return true;
  }

  return (
    <div className="card mt-4" id="lock">
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${has ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-900"}`}><PadlockIcon closed={has} className="h-6 w-6" /></span>
        <div>
          <h3 className="font-semibold">{has ? "Your form is locked" : "Lock your form with a password"}</h3>
          <p className="mt-0.5 text-sm text-stone-600">
            {has
              ? "Other staff cannot open your form. Only you (with your password), your line manager and HR can read it."
              : "Choose a password that only you know, then slide to lock. After that, other staff cannot open your form; only you, your line manager and HR can. You must do this before you can submit. Write the password down: you will need it to open your form again."}
          </p>
        </div>
      </div>
      {msg && <p className={`mt-3 rounded-xl p-3 text-sm font-semibold ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`} role="alert">{msg.t}</p>}
      {open ? (
        <form onSubmit={(e) => e.preventDefault()} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">{has ? "New password" : "Choose a password"}
            <PasswordInput wrapperClassName="mt-1" autoComplete="new-password" maxLength={64} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" />
          </label>
          <label className="text-sm font-semibold">Type it again
            <PasswordInput wrapperClassName="mt-1" autoComplete="new-password" maxLength={64} value={again} onChange={(e) => setAgain(e.target.value)} />
          </label>
          <div className="sm:col-span-2">
            <SlideToLock key={round} label={has ? "Slide to save new password" : "Slide to lock your form"} doneLabel="Locked" onComplete={save} />
            {has && <button type="button" className="btn mt-3" onClick={() => { setOpen(false); setMsg(null); setPw(""); setAgain(""); }}>Cancel</button>}
          </div>
        </form>
      ) : (
        <button type="button" className="btn mt-3" onClick={() => { setOpen(true); setMsg(null); setRound((n) => n + 1); }}>Change password</button>
      )}
    </div>
  );
}
