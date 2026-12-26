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
  return (
    <span className={cn("chip border-2 border-border", accentBg[accent], className)}>
      {children}
    </span>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("eyebrow", className)}>{children}</p>;
}

export function Bar({
  percent,
  accent = "ink",
  className,
}: {
  percent: number;
  accent?: AccentKey;
  className?: string;
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className={cn(
        "h-3 w-full overflow-hidden rounded-full border-2 border-border bg-muted",
        className,
      )}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", accentBg[accent])}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  accent = "ink",
  mono = true,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: AccentKey;
  mono?: boolean;
}) {
  return (
    <Panel className="relative overflow-hidden p-4">
      <span className={cn("absolute inset-x-0 top-0 h-1.5", accentBg[accent])} />
      <Eyebrow className="text-[0.625rem]">{label}</Eyebrow>
      <p
        className={cn("mt-1.5 text-3xl leading-none font-bold", mono && "font-mono tracking-tight")}
      >
        {value}
      </p>
      {sub ? <p className="mt-1 text-xs text-muted-foreground">{sub}</p> : null}
    </Panel>
  );
}

/** The quiet buttons of the dashboard, Today, coding stats and profile; also used on links. */
export const blueBtn =
  "cursor-pointer rounded-xl border-0 bg-blue-600 text-white shadow-xs hover:bg-blue-700";
export const softBtn =
  "cursor-pointer rounded-xl border border-gray-200 bg-white text-gray-700 shadow-xs hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700";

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
  variant?: "solid" | "outline" | "accent" | "ghost" | "blue" | "soft";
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
      disabled={disabled}
      aria-expanded={expanded}
      onClick={onClick}
      className={cn(
        "press inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-border font-bold whitespace-nowrap disabled:opacity-40",
        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm",
        variant === "solid" && "bg-primary text-primary-foreground shadow-hard-sm",
        variant === "accent" && "bg-lime text-lime-foreground shadow-hard-sm",
        variant === "outline" && "bg-card text-card-foreground shadow-hard-sm",
        variant === "blue" && blueBtn,
        variant === "soft" && softBtn,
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
      <span className="eyebrow text-[0.625rem]">{label}</span>
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

export const inputClass =
  "w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm text-card-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring";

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
