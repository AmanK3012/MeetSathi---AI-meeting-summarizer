import { CircleCheck, Gavel } from "lucide-react";
import {
  FeatureGrid,
  FeatureText,
  FeatureVisual,
  Serif,
} from "./shared";

const decisions = [
  {
    text: "Ship onboarding v2 by March 30",
    owner: "Maya Chen",
    time: "12:04",
    fresh: true,
  },
  {
    text: "Move sprint demos to Thursdays",
    owner: "Daniel Osei",
    time: "12:09",
  },
  {
    text: "Adopt Notion as single source of truth",
    owner: "Sofia Alvarez",
    time: "12:14",
  },
];

export function Decisions() {
  return (
    <section id="decisions" className="scroll-mt-32">
      <FeatureGrid>
        <FeatureText
          eyebrow="Decision Detection"
          title={
            <>
              Decisions, caught
              <br />
              <Serif className="text-gradient">the moment they're made</Serif>
            </>
          }
          subtitle="A dedicated language model watches the conversation for finalized calls and surfaces them as a clean list — with who said it and when, and zero duplicates across the whole meeting."
          bullets={[
            "Auto-detects resolved decisions from conversation context",
            "Deduplicates — the same call never appears twice",
            "Captures speaker, timestamp, and full context",
          ]}
        />
        <FeatureVisual>
          <div className="glass relative rounded-[28px] p-2.5">
            <div className="rounded-[22px] border border-white/70 bg-white/80 p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15">
                    <Gavel className="h-4.5 w-4.5 text-brand-600" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-slate-900">
                      Decisions
                    </p>
                    <p className="text-[11px] text-slate-500">
                      3 detected · no duplicates
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                  <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>

              <div className="mt-6 space-y-3">
                {decisions.map((d) => (
                  <div
                    key={d.text}
                    className="relative flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    {d.fresh && (
                      <span className="absolute -right-2 -top-2 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-glow">
                        NEW
                      </span>
                    )}
                    <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900">
                        {d.text}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {d.owner} · {d.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FeatureVisual>
      </FeatureGrid>
    </section>
  );
}
