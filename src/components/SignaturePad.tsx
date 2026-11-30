"use client";
import { useEffect, useRef, useState } from "react";

const W = 600, H = 200;

/** Draw with mouse/finger, upload a picture, or paste (Ctrl+V). Always outputs a small PNG data URL. */
export default function SignaturePad({ value, onChange }: { value?: string; onChange: (png: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [has, setHas] = useState(!!value);
  const [note, setNote] = useState("");

  const ctx = () => ref.current!.getContext("2d")!;
  const clearCanvas = () => ctx().clearRect(0, 0, W, H);

  function paintImage(src: string) {
    const img = new Image();
    img.onload = () => {
      clearCanvas();
      const k = Math.min((W - 20) / img.width, (H - 20) / img.height, 1.5);
      const w = img.width * k, h = img.height * k;
      ctx().drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      setHas(true); setNote("");
      onChange(ref.current!.toDataURL("image/png"));
    };
    img.onerror = () => setNote("That file could not be read as an image.");
    img.src = src;
  }
  function fromFile(f?: File | null) {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setNote("Please choose an image file (PNG or JPG).");
    const r = new FileReader();
    r.onload = () => paintImage(String(r.result));
    r.readAsDataURL(f);
  }

  useEffect(() => { if (value) { const img = new Image(); img.onload = () => { clearCanvas(); ctx().drawImage(img, 0, 0, W, H); }; img.src = value; } }, []); // eslint-disable-line
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      if (item) { e.preventDefault(); fromFile(item.getAsFile()); }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }); // eslint-disable-line

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const down = (e: React.PointerEvent) => { ref.current!.setPointerCapture(e.pointerId); drawing.current = true; last.current = pos(e); };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const p = pos(e), c = ctx(), l = last.current ?? p;
    c.strokeStyle = "#111827"; c.lineWidth = 3; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(p.x, p.y); c.stroke(); last.current = p;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false; last.current = null; setHas(true); setNote("");
    onChange(ref.current!.toDataURL("image/png"));
  };
  const clear = () => { clearCanvas(); setHas(false); onChange(""); };

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-stone-400 bg-white">
        <canvas ref={ref} width={W} height={H} aria-label="Signature drawing area" className="block h-40 w-full cursor-crosshair touch-none sm:h-48"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} />
        {!has && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-stone-400">Sign here with your mouse or finger</span>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className="btn !min-h-9" onClick={clear}>Clear</button>
        <label className="btn !min-h-9 cursor-pointer">Upload signature image
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { fromFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <span className="text-xs text-stone-500">or copy a signature image and press <b>Ctrl+V</b> (Cmd+V) on this page</span>
      </div>
      {note && <p className="mt-2 text-sm text-red-700" role="alert">{note}</p>}
    </div>
  );
}
