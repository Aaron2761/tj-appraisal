"use client";
import { useRef, useState } from "react";
import { PadlockIcon } from "./LockIcons";

const KNOB = 52, PAD = 4;

/** Drag the knob all the way to the right to confirm. Keyboard: focus the knob and press Enter, Space or the right arrow. */
export default function SlideToLock({ label, doneLabel = "Locked", busyLabel = "Locking…", onComplete }: {
  label: string; doneLabel?: string; busyLabel?: string; onComplete: () => Promise<boolean>;
}) {
  const track = useRef<HTMLDivElement>(null);
  const start = useRef(0);
  const [x, setX] = useState(0);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const maxX = () => Math.max(1, (track.current?.clientWidth ?? 320) - KNOB - PAD * 2);

  async function finish() {
    if (busy || done) return;
    setBusy(true); setX(maxX());
    const ok = await onComplete();
    setBusy(false);
    if (ok) setDone(true); else setX(0);
  }
  function down(e: React.PointerEvent<HTMLButtonElement>) {
    if (busy || done) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = e.clientX - x; setDrag(true);
  }
  function move(e: React.PointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    setX(Math.min(maxX(), Math.max(0, e.clientX - start.current)));
  }
  function up() {
    if (!drag) return;
    setDrag(false);
    if (x >= maxX() * 0.9) void finish(); else setX(0);
  }
  function key(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); void finish(); }
  }

  const pct = Math.round((x / maxX()) * 100);
  const ease = drag ? "none" : "all .25s ease";
  return (
    <div ref={track} style={{ touchAction: "none" }}
      className={`relative h-[60px] w-full max-w-md select-none overflow-hidden rounded-full border ${done ? "border-emerald-300 bg-emerald-50" : "border-stone-300 bg-stone-100"}`}>
      <div className={`absolute inset-y-0 left-0 rounded-full ${done ? "bg-emerald-200" : "bg-tomato-100"}`} style={{ width: x + KNOB + PAD * 2, transition: ease }} />
      <span className={`pointer-events-none absolute inset-0 flex items-center justify-center pl-12 text-sm font-semibold ${done ? "text-emerald-800" : "text-stone-500"}`}
        style={{ opacity: done || busy ? 1 : Math.max(0, 1 - pct / 70) }}>
        {done ? doneLabel : busy ? busyLabel : <>{label}<span className="ml-2 tracking-[-0.2em] text-stone-600" aria-hidden="true">›››</span></>}
      </span>
      <button type="button" role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={done ? 100 : pct}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className={`absolute left-1 top-1 flex h-[52px] w-[52px] items-center justify-center rounded-full text-white shadow-md outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tomato-700 ${done ? "bg-emerald-600" : "bg-tomato-600"} ${drag ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ transform: `translateX(${x}px)`, transition: ease }}>
        <PadlockIcon closed={done || pct >= 90} className="h-6 w-6" />
      </button>
    </div>
  );
}
