import { FileText, RefreshCw, Copy } from "lucide-react";
import {
  FeatureGrid,
  FeatureText,
  FeatureVisual,
  Serif,
} from "./shared";

const bullets = [
  "Team aligned on shipping the new onboarding flow by March 30 to hit quarterly targets.",
  "Daniel owns the API and webhook work; Sofia coordinates launch page with marketing.",
  "Main risk: webhook reliability needs validation ahead of the launch window.",
];

export function Summary() {
  return (
    <section id="summary" className="scroll-mt-32">
      <FeatureGrid reversed>
        <FeatureText
          eyebrow="AI Meeting Summary"
          title={
            <>
              An executive summary,
              <br />
              <Serif className="text-gradient">drafted for you</Serif>
            </>
          }
          subtitle="Every 60 seconds, a rolling abstractive summary condenses everything discussed into crisp, decision-ready bullets — no second-by-second fluff, no context loss."
          bullets={[
            "Abstractive summaries that read like a chief of staff wrote them",
            "Regenerates continuously as the meeting evolves",
            "One-click copy straight into your notes or Notion",
          ]}
        />
        <FeatureVisual reversed>
          <div className="glass relative rounded-[28px] p-2.5">
            <div className="rounded-[22px] border border-white/70 bg-white/80 p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15">
                    <FileText className="h-4.5 w-4.5 text-brand-600" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-slate-900">
                      Executive Summary
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Refreshed 40s ago · 3 bullets
                    </p>
                  </div>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-full border border-slate-200/80 bg-white/70 text-slate-500 transition-colors hover:text-brand-600">
                  <Copy className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {bullets.map((b, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                      {i + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-slate-700">{b}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
                <RefreshCw className="h-3.5 w-3.5 animate-[spin_8s_linear_infinite] text-brand-500" />
                Regenerated from the last 60 seconds of conversation
              </div>
            </div>
          </div>
          <div className="glass absolute -left-4 -bottom-5 hidden items-center gap-2 rounded-full px-4 py-2 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-medium text-slate-700">
              Ready to copy in Notion
            </span>
          </div>
        </FeatureVisual>
      </FeatureGrid>
    </section>
  );
}
