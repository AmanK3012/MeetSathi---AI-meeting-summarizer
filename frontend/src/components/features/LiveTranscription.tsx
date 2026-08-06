import { Mic } from "lucide-react";
import {
  FeatureGrid,
  FeatureText,
  FeatureVisual,
  Serif,
} from "./shared";

const lines = [
  {
    name: "Maya Chen",
    color: "bg-brand-500",
    time: "12:04",
    text: "If we ship the new onboarding flow by the 30th, we hit the quarter target.",
  },
  {
    name: "Daniel Osei",
    color: "bg-slate-400",
    time: "12:05",
    text: "Agreed. I'll take the API work — the webhooks are the only real blocker.",
  },
  {
    name: "Maya Chen",
    color: "bg-brand-500",
    time: "12:05",
    text: "Great, let's lock that in for the roadmap.",
  },
  {
    name: "Sofia Alvarez",
    color: "bg-slate-400",
    time: "12:06",
    text: "I'll coordinate with marketing on the launch page this week.",
  },
];

function LiveWave() {
  return (
    <div className="flex h-6 items-end gap-[3px]">
      {Array.from({ length: 22 }).map((_, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom animate-wave rounded-full bg-brand-500/50"
          style={{
            height: `${8 + ((i * 17) % 18)}px`,
            animationDelay: `${(i % 8) * 0.08}s`,
          }}
        />
      ))}
    </div>
  );
}

export function LiveTranscription() {
  return (
    <section id="transcription" className="scroll-mt-32">
      <FeatureGrid>
        <FeatureText
          eyebrow="Live Transcription"
          title={
            <>
              Every word, <Serif className="text-gradient">as it's spoken</Serif>
            </>
          }
          subtitle="faster-whisper transcribes the tab audio in real time and attaches speaker labels to every line — so the transcript reads like a script, not a wall of text."
          bullets={[
            "Near-instant transcription powered by local Whisper models",
            "Speaker diarization that resolves real names, not Speaker 0",
            "Streams into a synced, time-stamped live transcript",
          ]}
        />
        <FeatureVisual>
          <div className="glass relative rounded-[28px] p-2.5">
            <div className="rounded-[22px] border border-white/70 bg-white/80 p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15">
                    <Mic className="h-4.5 w-4.5 text-brand-600" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-slate-900">
                      Design Sync
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Live · 12:06 · 4 speakers
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-red-600">
                  <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-red-500" />
                  Live
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {lines.map((line) => (
                  <div key={line.text} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white ${line.color}`}
                    >
                      {line.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")}
                    </span>
                    <div className="flex-1 leading-snug">
                      <p className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                        {line.name}
                        <span className="font-normal text-slate-400">
                          {line.time}
                        </span>
                      </p>
                      <p className="text-sm text-slate-600">{line.text}</p>
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-2 pl-10">
                  <span className="h-4 w-1.5 animate-cursor bg-brand-600" />
                  <LiveWave />
                </div>
              </div>
            </div>
          </div>
          <div className="glass absolute -right-4 -top-5 hidden items-center gap-2 rounded-full px-4 py-2 sm:flex">
            <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-500" />
            <span className="text-xs font-medium text-slate-700">
              0.4s behind real time
            </span>
          </div>
        </FeatureVisual>
      </FeatureGrid>
    </section>
  );
}
