"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconCheck, IconArrowRight } from "@/components/Icons";

type P = { id: string; name: string; title: string; done: boolean };

export default function NameList({ people }: { people: P[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  async function open(id: string) {
    setBusy(id); setErr("");
    const r = await fetch("/api/staff/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ staffId: id }) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { window.location.href = "/staff-login?next=" + encodeURIComponent(window.location.pathname); return; }
    if (!r.ok) { setBusy(""); return setErr(j.error || "Could not open the form."); }
    router.push(`/form/${j.id}`);
  }
  const shown = people.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      {err && <div className="banner border-red-300 bg-red-50 text-red-800" role="alert">{err}</div>}
      {people.length > 8 && <input className="field mb-3" placeholder="Search your name…" aria-label="Search your name" value={q} onChange={(e) => setQ(e.target.value)} />}
      <ul className="grid gap-2 sm:grid-cols-2">
        {shown.map((p) => (
          <li key={p.id}>
            <button disabled={!!busy} onClick={() => open(p.id)} className="card flex min-h-20 w-full cursor-pointer items-center justify-between gap-3 text-left transition hover:border-tomato-500 hover:shadow-md disabled:opacity-60">
              <span><span className="block text-base font-extrabold text-stone-900">{p.name}</span><span className="block text-sm text-stone-500">{p.title}</span></span>
              <span className={`badge gap-1 ${p.done ? "bg-emerald-100 text-emerald-800" : "bg-tomato-100 text-tomato-700"}`}>
                {busy === p.id ? "Opening…" : p.done ? <>Submitted <IconCheck width={13} height={13} strokeWidth={3} /></> : <>Open form <IconArrowRight width={13} height={13} /></>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="text-stone-500">No match.</p>}
    </div>
  );
}
