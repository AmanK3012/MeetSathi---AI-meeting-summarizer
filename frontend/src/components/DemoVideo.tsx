import { useState } from "react";
import { motion } from "framer-motion";
import { Mic } from "lucide-react";

const WAVE_BARS = 26;

function Waveform() {
  return (
    <div className="flex h-9 items-end gap-1">
      {Array.from({ length: WAVE_BARS }).map((_, i) => (
        <span
          key={i}
          className="w-1 origin-bottom animate-wave rounded-full bg-brand-500/60"
          style={{
            height: `${14 + ((i * 13) % 26)}px`,
            animationDelay: `${(i % 10) * 0.09}s`,
          }}
        />
      ))}
    </div>
  );
}

const transcriptLines = [
  { name: "Maya Chen", color: "bg-brand-500", text: "If we ship the new onboarding flow by the 30th, we hit the quarter target." },
  { name: "Daniel Osei", color: "bg-slate-400", text: "Agreed. I'll take the API work — the webhooks are the only real blocker." },
  { name: "Maya Chen", color: "bg-brand-500", text: "Great, let's lock that in for the roadmap." },
  { name: "Sofia Alvarez", color: "bg-slate-400", text: "I'll coordinate with marketing on the launch page this week." },
];

export function DemoVideo() {
  const [missing, setMissing] = useState(true);

  return (
    <div className="noise relative aspect-video overflow-hidden bg-gradient-to-b from-slate-100 to-slate-200/60">
      <video
        className="absolute inset-0 h-full w-full object-cover"
        src="/demo.mp4"
        autoPlay
        muted
        loop
        playsInline
        onCanPlay={() => setMissing(false)}
        onError={() => setMissing(true)}
      />

      {missing && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 1 }}
        className="relative flex h-full flex-col justify-between gap-4 p-6 sm:p-8"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-600 text-white shadow-glow">
              <Mic className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-slate-900">Design Sync</p>
              <p className="text-[11px] text-slate-500">
                Live transcription · Google Meet
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-red-600">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-red-500" />
            Live
          </span>
        </div>

        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.28 } },
          }}
          className="space-y-3"
        >
          {transcriptLines.map((line) => (
            <motion.div
              key={line.name + line.text}
              variants={{
                hidden: { opacity: 0, x: -14 },
                show: { opacity: 1, x: 0, transition: { duration: 0.5 } },
              }}
              className="flex items-start gap-3"
            >
              <span
                className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white ${line.color}`}
              >
                {line.name.split(" ").map((w) => w[0]).join("")}
              </span>
              <div className="leading-snug">
                <p className="text-xs font-semibold text-slate-800">
                  {line.name}
                </p>
                <p className="text-sm text-slate-600">{line.text}</p>
              </div>
            </motion.div>
          ))}
          <motion.p
            variants={{
              hidden: { opacity: 0 },
              show: { opacity: 1, transition: { delay: 1.4 } },
            }}
            className="ml-10 h-4 w-2 animate-cursor bg-brand-600"
          />
        </motion.div>

        <Waveform />
      </motion.div>
      )}
    </div>
  );
}
