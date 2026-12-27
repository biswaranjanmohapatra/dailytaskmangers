import { cn } from "@/lib/utils";

/** A small single-choice switch, used for the platform and period filters. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={cn(
            "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-colors",
            o.id === value
              ? "bg-blue-600 text-white shadow-xs"
              : "text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
