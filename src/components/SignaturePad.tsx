"use client";
import { useEffect, useRef } from "react";
import { IconUpload, IconX } from "./Icons";

const W = 600, H = 200;

/** Draw a signature with finger / mouse / pen, or upload / paste a picture of one. */
export default function SignaturePad({ value, onChange, label }: { value?: string; onChange: (v: string) => void; label: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const down = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const ctx = () => {
    const c = cv.current?.getContext("2d");
    if (c) { c.lineWidth = 3; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#111827"; }
    return c ?? null;
  };
  const emit = () => { if (cv.current) onChange(cv.current.toDataURL("image/png")); };
  const pos = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };

  useEffect(() => {
    if (!value) return;
    const img = new Image();
    img.onload = () => ctx()?.drawImage(img, 0, 0, W, H);
    img.src = value;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    cv.current!.setPointerCapture(e.pointerId);
    down.current = true; last.current = pos(e);
    const c = ctx(); if (!c) return;
    c.beginPath(); c.arc(last.current.x, last.current.y, 1.2, 0, Math.PI * 2); c.fillStyle = "#111827"; c.fill();
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!down.current || !last.current) return;
    const p = pos(e), c = ctx(); if (!c) return;
    c.beginPath(); c.moveTo(last.current.x, last.current.y); c.lineTo(p.x, p.y); c.stroke();
    last.current = p;
  }
  function end() { if (!down.current) return; down.current = false; last.current = null; emit(); }
  function clear() { ctx()?.clearRect(0, 0, W, H); onChange(""); }

  function loadFile(f: File) {
    if (!f.type.startsWith("image/")) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const c = ctx(); if (!c) return;
      c.clearRect(0, 0, W, H);
      const k = Math.min(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
      c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      URL.revokeObjectURL(url); emit();
    };
    img.src = url;
  }
  function paste(e: React.ClipboardEvent) {
    for (const it of Array.from(e.clipboardData.items)) {
      if (it.type.startsWith("image/")) { const f = it.getAsFile(); if (f) { e.preventDefault(); loadFile(f); } return; }
    }
  }

  return (
    <div className="mt-2" onPaste={paste} tabIndex={0} aria-label={label}>
      <canvas ref={cv} width={W} height={H} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={end}
        className="h-auto w-full cursor-crosshair rounded-lg border border-stone-300 bg-white" style={{ touchAction: "none", aspectRatio: `${W} / ${H}` }} />
      <p className="mt-1 text-xs text-stone-500">Draw your signature above with your finger, pen or mouse. You can also upload a picture of it, or click here and paste one (Ctrl+V).</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn !min-h-11 !px-3" onClick={clear}><IconX width={18} height={18} /> Clear</button>
        <button type="button" className="btn !min-h-11 !px-3" onClick={() => file.current?.click()}><IconUpload width={18} height={18} /> Upload picture</button>
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ""; }} />
      </div>
    </div>
  );
}
