import { useState } from "react";

import { cn } from "@/lib/utils";

const SIDE = 92;

/**
 * The day as a stack of slabs, one per task: finished ones are solid, open ones an outline above
 * them. Drawn with CSS 3D (no WebGL), so it costs nothing to load. Decorative: the count is always
 * written next to it.
 */
export function DayStack({
  done,
  total,
  className,
}: {
  done: number;
  total: number;
  className?: string;
}) {
  // Only slabs added while the page is open are set down; the first view shows them in place.
  const [seen, setSeen] = useState({ done, from: done });
  if (seen.done !== done) setSeen({ done, from: Math.min(seen.done, done) });

  const slabs = Math.max(1, Math.min(total, 12));
  const filled = total > slabs ? Math.floor((done / total) * slabs) : done;
  const depth = Math.min(20, Math.floor(100 / slabs));
  const gap = 4;
  const height = slabs * (depth + gap);

  return (
    <div
      aria-hidden="true"
      className={cn("relative shrink-0", className)}
      style={{ width: SIDE * 1.5, height: SIDE * 0.86 + height * 0.82 }}
    >
      <div
        className="absolute left-1/2 [transform-style:preserve-3d]"
        style={{
          width: SIDE,
          height: SIDE,
          bottom: -SIDE * 0.07,
          marginLeft: -SIDE / 2,
          transform: "rotateX(55deg) rotateZ(45deg)",
        }}
      >
        {Array.from({ length: slabs }, (_, i) => {
          const solid = i < filled;
          return (
            <div
              key={`${i}-${solid}`}
              className="absolute inset-0 [transform-style:preserve-3d]"
              style={{ transform: `translateZ(${i * (depth + gap)}px)` }}
            >
              <div
                className={cn(
                  "absolute inset-0 [transform-style:preserve-3d]",
                  solid && i >= seen.from && "set-down",
                )}
              >
                {solid ? (
                  <>
                    <span
                      className="absolute inset-0 rounded-[3px] bg-done"
                      style={{ transform: `translateZ(${depth}px)` }}
                    />
                    <span
                      className="absolute right-0 bottom-0 left-0 origin-bottom bg-[color-mix(in_oklab,var(--done)_78%,black)]"
                      style={{ height: depth, transform: "rotateX(-90deg)" }}
                    />
                    <span
                      className="absolute top-0 right-0 bottom-0 origin-right bg-[color-mix(in_oklab,var(--done)_60%,black)]"
                      style={{ width: depth, transform: "rotateY(90deg)" }}
                    />
                  </>
                ) : (
                  <span
                    className="absolute inset-0 rounded-[3px] border-2 border-gray-300 dark:border-zinc-600"
                    style={{ transform: `translateZ(${depth}px)` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
