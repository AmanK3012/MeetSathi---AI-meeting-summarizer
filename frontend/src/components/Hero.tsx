import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CircleCheck, Play, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DemoVideo } from "@/components/DemoVideo";
import { Serif } from "@/components/SectionHeader";
import { container, fadeUp } from "@/components/Reveal";

import { useAuth } from "@/context/AuthContext";

function FloatingCard({
  className,
  delay = 0,
  children,
}: {
  className?: string;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <motion.div
      className={`absolute z-10 ${className ?? ""}`}
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="animate-float" style={{ animationDelay: `${delay + 1}s` }}>
        {children}
      </div>
    </motion.div>
  );
}

export function Hero() {
  const { isAuthenticated } = useAuth();

  return (
    <section id="top" className="relative overflow-hidden pb-20 pt-36 sm:pt-44 lg:pb-28">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-2 lg:gap-12">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-xl"
        >
          <motion.div variants={fadeUp}>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/5 px-4 py-1.5 text-xs font-medium text-brand-700">
              <Sparkles className="h-3.5 w-3.5" />
              Meetसाथी 2.0 — now with AI meeting search
              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                NEW
              </span>
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="mt-8 text-balance text-5xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl"
          >
            Your meetings,
            <br />
            <Serif className="text-gradient">understood</Serif> before
            <br />
            they end.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="mt-7 max-w-lg text-pretty text-lg leading-relaxed text-slate-600"
          >
            Meetसाथी captures every Google Meet and turns it into a live
            transcript, speaker-labelled summary, decisions, action items, and a
            searchable memory — all running 100% locally on your machine.
          </motion.p>

          <motion.div variants={fadeUp} className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              to={isAuthenticated ? "/dashboard" : "/signup"}
              className={buttonVariants({ size: "lg" })}
            >
              {isAuthenticated ? "Go to Dashboard" : "Start for free"}
              <ArrowRight className="h-5 w-5" />
            </Link>
            <a
              href="#demo"
              className={buttonVariants({ size: "lg", variant: "secondary" })}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-600 text-white">
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </span>
              Watch the demo
            </a>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500"
          >
            <span className="flex items-center gap-2">
              <CircleCheck className="h-4 w-4 text-brand-600" />
              Free forever plan
            </span>
            <span className="flex items-center gap-2">
              <CircleCheck className="h-4 w-4 text-brand-600" />
              No credit card
            </span>
            <span className="flex items-center gap-2">
              <span className="flex -space-x-1">
                {["MC", "DO", "SA"].map((i, idx) => (
                  <span
                    key={i}
                    className={`grid h-6 w-6 place-items-center rounded-full border-2 border-white text-[9px] font-bold text-white ${
                      idx === 0
                        ? "bg-brand-500"
                        : idx === 1
                          ? "bg-slate-500"
                          : "bg-brand-700"
                    }`}
                  >
                    {i}
                  </span>
                ))}
              </span>
              4.9 from 2,000+ teams
            </span>
          </motion.div>
        </motion.div>

        <motion.div
          id="demo"
          initial={{ opacity: 0, y: 32, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative scroll-mt-32"
        >
          <div className="glass-deep relative rounded-[32px] p-3">
            <div className="rounded-[26px] overflow-hidden border border-white/60 shadow-soft-lg">
              <DemoVideo />
            </div>
          </div>

          <FloatingCard className="-left-6 top-16 hidden sm:block lg:-left-14" delay={0.9}>
            <div className="glass flex items-center gap-3 rounded-2xl px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15">
                <Sparkles className="h-4.5 w-4.5 text-emerald-600" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-900">
                  Summary ready
                </p>
                <p className="text-[11px] text-slate-500">3 decisions extracted</p>
              </div>
            </div>
          </FloatingCard>

          <FloatingCard className="-right-4 bottom-16 hidden sm:block lg:-right-12" delay={1.2}>
            <div className="glass flex items-center gap-3 rounded-2xl px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15">
                <CircleCheck className="h-4.5 w-4.5 text-brand-600" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-900">
                  Daniel Osei
                </p>
                <p className="text-[11px] text-slate-500">Assigned 2 action items</p>
              </div>
            </div>
          </FloatingCard>
        </motion.div>
      </div>
    </section>
  );
}
