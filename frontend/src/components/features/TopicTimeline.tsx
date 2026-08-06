import { Play, Waypoints } from "lucide-react";
import {
  FeatureGrid,
  FeatureText,
  FeatureVisual,
  Serif,
} from "./shared";

const topics = [
  { time: "00:00", label: "Kickoff", active: false },
  { time: "03:12", label: "Roadmap & priorities", active: true },
  { time: "08:45", label: "Onboarding redesign", active: false },
  { time: "14:20", label: "Launch logistics", active: false },
  { time: "19:37", label: "Decisions & next steps", active: false },
];

export function TopicTimeline() {
  return (
    <section id="timeline" className="scroll-mt-32">
      <FeatureGrid>
        <FeatureText
          eyebrow="Topic Timeline"
          title={
            <>
              A chapter map
              <br />
              <Serif className="text-gradient">of every meeting</Serif>
            </>
          }
          subtitle="Meetसाथी watches for semantic shifts in the conversation and titles each new topic automatically. The result is a YouTube-style chapter bar that lets you jump straight to any part of the meeting."
          bullets={[
            "Auto-titles topics as the conversation drifts",
            "Click any chapter to jump to that exact moment",
            "Perfect for catching up on only what matters to you",
          ]}
        />
        <FeatureVisual>
          <div className="glass relative rounded-[28px] p-2.5">
            <div className="rounded-[22px] border border-white/70 bg-white/80 p-6 sm:p-7">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15">
                  <Waypoints className="h-4.5 w-4.5 text-brand-600" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-slate-900">
                    Topic Chapters
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Design Sync · 5 topics
                  </p>
                </div>
              </div>

              <div className="relative mt-7 px-2">
                <div className="absolute left-2 right-2 top-[7px] h-0.5 rounded-full bg-slate-200" />
                <div className="absolute left-2 top-[7px] h-0.5 w-1/2 rounded-full bg-gradient-to-r from-brand-600 to-brand-400" />
                <div className="relative flex justify-between">
                  {topics.map((t, i) => (
                    <div key={t.label} className="flex flex-col items-center gap-3 text-center">
                      <span
                        className={`grid h-4 w-4 place-items-center rounded-full border-2 bg-white ${
                          t.active ? "border-brand-600" : "border-slate-300"
                        }`}
                      >
                        {t.active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                        )}
                      </span>
                      <span
                        className={`max-w-[80px] text-[11px] leading-tight ${
                          t.active
                            ? "font-semibold text-brand-700"
                            : "text-slate-500"
                        }`}
                      >
                        {t.label}
                      </span>
                      <span className="text-[10px] font-medium tabular-nums text-slate-400">
                        {t.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex items-center gap-3 rounded-2xl bg-slate-50/80 p-4">
                <button
                  type="button"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white shadow-glow transition-transform hover:scale-105"
                  aria-label="Play topic"
                >
                  <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                </button>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    Now playing · Roadmap &amp; priorities
                  </p>
                  <p className="text-xs text-slate-500">
                    Jump to 03:12 · 6 minutes in
                  </p>
                </div>
                <span className="ml-auto shrink-0 rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                  12:04
                </span>
              </div>
            </div>
          </div>
        </FeatureVisual>
      </FeatureGrid>
    </section>
  );
}
