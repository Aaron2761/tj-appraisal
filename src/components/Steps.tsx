import { IconCheck } from "./Icons";

export default function Steps({ current }: { current: 1 | 2 | 3 | 4 }) {
  const steps = ["Department", "Your name", "Questions", "Submit"];
  return (
    <ol className="mb-8 flex items-center gap-2 text-sm font-semibold" aria-label="Progress">
      {steps.map((s, i) => {
        const n = i + 1, done = n < current, now = n === current;
        return (
          <li key={s} className="flex flex-1 items-center gap-2" aria-current={now ? "step" : undefined}>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-semibold ${now ? "bg-sea-600 text-white" : done ? "bg-emerald-700 text-white" : "bg-stone-200 text-stone-700"}`}>{done ? <IconCheck width={14} height={14} strokeWidth={3} /> : n}</span>
            <span className={`${now ? "inline" : "hidden sm:inline"} ${now ? "text-stone-900" : "text-stone-600"}`}>{s}</span>
            {n < 4 && <span className="h-px flex-1 bg-stone-300" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
