"use client";
import { useState } from "react";

/** A password box with an eye button: people can see what they are typing, and hide it again if they like. */
export default function PasswordInput({ className = "", wrapperClassName = "", defaultVisible = true, ...p }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { wrapperClassName?: string; defaultVisible?: boolean }) {
  const [show, setShow] = useState(defaultVisible);
  return (
    <div className={`relative ${wrapperClassName}`}>
      <input {...p} type={show ? "text" : "password"} className={`field pr-12 ${className}`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} title={show ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-stone-500 hover:text-stone-900">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          {show
            ? <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
            : <><path d="M3 3l18 18" /><path d="M10.6 5.1A9.9 9.9 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.1 4M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>}
        </svg>
      </button>
    </div>
  );
}
