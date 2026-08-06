import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal, container, fadeUp } from "@/components/Reveal";
import { Serif } from "@/components/SectionHeader";

export function FeatureShell({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn("mx-auto max-w-7xl scroll-mt-32 px-6 py-24 lg:py-28", className)}
    >
      <Reveal>{children}</Reveal>
    </section>
  );
}

export function FeatureGrid({
  reversed,
  children,
}: {
  reversed?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
      {children}
    </div>
  );
}

export function FeatureVisual({
  children,
  className,
  reversed,
}: {
  children: ReactNode;
  className?: string;
  reversed?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative",
        reversed && "lg:order-first",
        className
      )}
    >
      {children}
    </motion.div>
  );
}

export function FeatureText({
  eyebrow,
  title,
  subtitle,
  bullets,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle: string;
  bullets: string[];
}) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
    >
      <motion.span
        variants={fadeUp}
        className="inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700"
      >
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-500" />
        {eyebrow}
      </motion.span>
      <motion.h3
        variants={fadeUp}
        className="mt-6 text-balance text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
      >
        {title}
      </motion.h3>
      <motion.p
        variants={fadeUp}
        className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-slate-600"
      >
        {subtitle}
      </motion.p>
      <motion.ul variants={fadeUp} className="mt-8 space-y-4">
        {bullets.map((b) => (
          <li key={b} className="flex items-start gap-3">
            <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
            <span className="leading-relaxed text-slate-700">{b}</span>
          </li>
        ))}
      </motion.ul>
    </motion.div>
  );
}

export { Serif };
