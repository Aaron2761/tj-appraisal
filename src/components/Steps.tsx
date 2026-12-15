import { IconCheck } from "./Icons";

export default function Steps({ current }: { current: 1 | 2 | 3 | 4 }) {
  const steps = ["Department", "Your name", "Questions", "Submit"];
  return (
    <ol className="mb-6 flex items-center gap-1 text-xs font-semibold sm:text-sm" aria-label="Progress">
      {steps.map((s, i) => {
        const n = i + 1, done = n < current, now = n === current;
        return (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${now ? "bg-tomato-600 text-white" : done ? "bg-olive-700 text-white" : "bg-stone-200 text-stone-500"}`}>{done ? <IconCheck width={14} height={14} strokeWidth={3} /> : n}</span>
            <span className={`hidden sm:inline ${now ? "text-stone-900" : "text-stone-500"}`}>{s}</span>
            {n < 4 && <span className="h-px flex-1 bg-stone-300" />}
          </li>
        );
      })}
    </ol>
  );
}
