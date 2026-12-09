"use client";
import { useState } from "react";
import PasswordInput from "@/components/PasswordInput";

export default function Account() {
  const [current, setC] = useState(""); const [next, setN] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current, next }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? { ok: true, t: "Password changed." } : { ok: false, t: j.error || "Failed." });
    if (r.ok) { setC(""); setN(""); }
  }
  return (
    <div className="card mx-auto mt-6 max-w-md">
      <h1 className="h1 mb-4">Change password</h1>
      {msg && <div className={`banner ${msg.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-300 bg-red-50 text-red-800"}`}>{msg.t}</div>}
      <form onSubmit={save} className="space-y-4">
        <div><label className="label" htmlFor="c">Current password</label><PasswordInput id="c" required value={current} onChange={(e) => setC(e.target.value)} /></div>
        <div><label className="label" htmlFor="n">New password (at least 6 characters)</label><PasswordInput id="n" required minLength={6} value={next} onChange={(e) => setN(e.target.value)} /></div>
        <button className="btn btn-primary">Save new password</button>
      </form>
    </div>
  );
}
