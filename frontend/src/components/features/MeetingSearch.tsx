import { ArrowUpRight, ScanSearch, Search } from "lucide-react";
import {
  FeatureGrid,
  FeatureText,
  FeatureVisual,
  Serif,
} from "./shared";

const QUERY = "pricing";

const results = [
  {
    title: "Pricing discussion · Mar 24",
    time: "12:04",
    snippet:
      "Maya: \"If we move to annual pricing with a launch discount, adoption should jump in Q2.\"",
  },
  {
    title: "Onboarding v2 planning · Mar 17",
    time: "08:45",
    snippet:
      "Daniel: \"Let's revisit the pricing tiers once the beta wraps up next month.\"",
  },
  {
    title: "Q3 Roadmap review · Mar 02",
    time: "10:20",
    snippet:
      "Sofia: \"Early customer feedback on pricing was positive — the usage-based model tested well.\"",
  },
];

function Highlight({ text, query }: { text: string; query: string }) {
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-[3px] bg-brand-500/15 px-0.5 text-brand-700">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

export function MeetingSearch() {
  return (
    <section id="search" className="scroll-mt-32">
      <FeatureGrid reversed>
        <FeatureText
          eyebrow="AI Meeting Search"
          title={
            <>
              Your whole meeting memory,
              <br />
              <Serif className="text-gradient">one query away</Serif>
            </>
          }
          subtitle={
            'Every transcript is indexed locally. Ask in plain language — "what did we agree about pricing in March?" — and land on the exact moment, with a jump-link back into the recording.'
          }
          bullets={[
            "Natural-language search across every meeting you've ever had",
            "Semantic matching — it understands intent, not just keywords",
            "Jump straight to the timestamp where it happened",
          ]}
        />
        <FeatureVisual reversed>
          <div className="glass relative rounded-[28px] p-2.5">
            <div className="rounded-[22px] border border-white/70 bg-white/80 p-6 sm:p-7">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15">
                  <ScanSearch className="h-4.5 w-4.5 text-brand-600" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-slate-900">
                    Meeting Search
                  </p>
                  <p className="text-[11px] text-slate-500">
                    128 meetings indexed · local
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3.5 shadow-sm focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-500/10">
                <Search className="h-5 w-5 shrink-0 text-brand-600" />
                <input
                  defaultValue={`what did we decide about ${QUERY}?`}
                  aria-label="Search meetings"
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
                <span className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline">
                  ⌘K
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {results.map((r) => (
                  <div
                    key={r.title}
                    className="group rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition-colors hover:border-brand-200 hover:bg-brand-500/5"
                  >
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {r.title}
                      </p>
                      <span className="text-[10px] font-medium text-slate-400">
                        {r.time}
                      </span>
                      <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-brand-600/10 px-2.5 py-1 text-[10px] font-semibold text-brand-700 opacity-0 transition-opacity group-hover:opacity-100">
                        Jump to moment
                        <ArrowUpRight className="h-3 w-3" />
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      <Highlight text={r.snippet} query={QUERY} />
                    </p>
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
