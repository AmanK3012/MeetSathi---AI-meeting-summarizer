import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex max-w-2xl flex-col",
        align === "center" ? "items-center text-center" : "items-start text-left",
        className
      )}
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-500" />
        {eyebrow}
      </span>
      <h2 className="mt-6 text-balance text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
        {title}
      </h2>
      {subtitle ? (
        <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-slate-600">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

export function Serif({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <em className={cn("font-serif italic tracking-tight", className)}>
      {children}
    </em>
  );
}
