import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { AccentKey } from "@/lib/tracks";

export const accentBg: Record<AccentKey, string> = {
  coral: "bg-coral text-coral-foreground",
  grape: "bg-grape text-grape-foreground",
  lime: "bg-lime text-lime-foreground",
  sky: "bg-sky text-sky-foreground",
  mint: "bg-mint text-mint-foreground",
  sun: "bg-sun text-sun-foreground",
  pink: "bg-pink text-pink-foreground",
  ink: "bg-primary text-primary-foreground",
};

export function Panel({
  children,
  className,
  flat,
}: {
  children: ReactNode;
  className?: string;
  flat?: boolean;
}) {
  return <div className={cn(flat ? "panel-flat" : "panel", className)}>{children}</div>;
}

export function Chip({
  children,
  accent = "ink",
  className,
}: {
  children: ReactNode;
  accent?: AccentKey;
  className?: string;
}) {
  return <span className={cn("chip", accentBg[accent], className)}>{children}</span>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("eyebrow", className)}>{children}</p>;
}

export function Bar({
  percent,
  className,
}: {
  percent: number;
  /** Kept for callers; every progress bar is the "done" green. */
  accent?: AccentKey;
  className?: string;
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-done transition-[width] duration-500 ease-out"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  /** Kept for callers; tiles are neutral so that colour keeps its meaning. */
  accent?: AccentKey;
}) {
  return (
    <Panel className="p-4">
      <Eyebrow>{label}</Eyebrow>
      <p className="mt-1.5 text-3xl leading-none font-bold tracking-tight">{value}</p>
      {sub ? <p className="mt-1 text-xs text-muted-foreground">{sub}</p> : null}
    </Panel>
  );
}

export function Btn({
  children,
  onClick,
  variant = "solid",
  size = "md",
  className,
  type = "button",
  disabled,
  title,
  "aria-expanded": expanded,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "solid" | "outline" | "accent" | "ghost";
  size?: "sm" | "md";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  title?: string;
  "aria-expanded"?: boolean;
}) {
  return (
    <button
      type={type}
      title={title}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "press inline-flex items-center justify-center gap-1.5 rounded-lg border border-border font-semibold whitespace-nowrap disabled:opacity-45",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-3.5 py-2 text-sm",
        variant === "solid" && "border-primary bg-primary text-primary-foreground shadow-hard-sm",
        variant === "accent" && "border-lime bg-lime text-lime-foreground shadow-hard-sm",
        variant === "outline" && "bg-card text-card-foreground shadow-hard-sm",
        variant === "ghost" && "border-transparent bg-transparent shadow-none",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="eyebrow">{label}</span>
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

export const inputClass =
  "w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-card-foreground placeholder:text-muted-foreground";

export function Empty({ children }: { children: ReactNode }) {
  return (
    <Panel flat className="border-dashed p-6 text-center text-sm text-muted-foreground">
      {children}
    </Panel>
  );
}

export function SectionHead({
  title,
  sub,
  right,
}: {
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {sub ? <p className="mt-0.5 text-sm text-muted-foreground">{sub}</p> : null}
      </div>
      {right}
    </div>
  );
}
