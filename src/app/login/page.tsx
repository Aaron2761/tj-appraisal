"use client";
import { useState } from "react";
import PasswordInput from "@/components/PasswordInput";

export default function Login() {
  const [username, setU] = useState(""); const [password, setP] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    setBusy(false);
    if (!r.ok) return setErr((await r.json().catch(() => ({}))).error || "Could not sign in.");
    window.location.href = "/dashboard";
  }
  return (
    <div className="card mx-auto mt-6 max-w-md !p-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" width={208} height={320} className="mb-3 h-16 w-auto" />
      <h1 className="h1 mb-1">Manager / HR login</h1>
      <p className="mb-4 text-sm text-stone-500">Staff don&apos;t need to log in. <a className="font-semibold text-tomato-700 underline" href="/staff">Go to the staff form</a></p>
      {err && <div className="banner border-red-300 bg-red-50 text-red-800" role="alert">{err}</div>}
      <form onSubmit={go} className="space-y-4">
        <div><label className="label" htmlFor="u">Username</label><input id="u" className="field" autoComplete="username" autoCapitalize="none" required value={username} onChange={(e) => setU(e.target.value)} /></div>
        <div><label className="label" htmlFor="p">Password</label><PasswordInput id="p" autoComplete="current-password" required value={password} onChange={(e) => setP(e.target.value)} /></div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
