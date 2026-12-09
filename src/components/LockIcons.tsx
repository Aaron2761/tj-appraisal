/** A clean padlock: open (shackle lifted) or closed. Sized by the parent via className. */
export function PadlockIcon({ closed, className = "h-6 w-6" }: { closed: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false"
      style={{ overflow: "visible" }}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" fill="currentColor" fillOpacity="0.15" />
      <path d={closed ? "M8 10.5V8a4 4 0 0 1 8 0v2.5" : "M8 10.5V8a4 4 0 0 1 7.6-1.7"} style={{ transition: "d .2s" }} />
      <circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}
