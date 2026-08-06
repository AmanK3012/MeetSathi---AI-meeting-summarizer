import { Check, ListChecks } from "lucide-react";
import {
  FeatureGrid,
  FeatureText,
  FeatureVisual,
  Serif,
} from "./shared";

const items = [
  { text: "Finalize webhook spec", owner: "Daniel Osei", due: "Fri", done: false },
  { text: "Draft launch page copy", owner: "Sofia Alvarez", due: "Mon", done: true },
  { text: "Book Q3 planning offsite", owner: "Maya Chen", due: "Wed", done: false },
];

const ownerColor: Record<string, string> = {
  "Daniel Osei": "bg-slate-700 text-white",
  "Sofia Alvarez": "bg-brand-600 text-white",
  "Maya Chen": "bg-slate-500 text-white",
};

export function ActionItems() {
  return (
    <section id="actions" className="scroll-mt-32">
      <FeatureGrid reversed>
        <FeatureText
          eyebrow="Action Items"
          title={
            <>
              Every next step,
              <br />
              <Serif className="text-gradient">already owned</Serif>
            </>
          }
          subtitle={
            'Meetसाथी converts commitments into trackable action items with an owner and a due date attached — so nothing slips through the gap between "I\'ll do that" and "did that?"'
          }
          bullets={[
            "Extracts commitments with owner and context",
            "Syncs to your calendar, task manager, or Notion",
            "Follow-up nudges for overdue items",
          ]}
        />
        <FeatureVisual reversed>
          <div className="glass relative rounded-[28px] p-2.5">
            <div className="rounded-[22px] border border-white/70 bg-white/80 p-6 sm:p-7">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15">
                  <ListChecks className="h-4.5 w-4.5 text-brand-600" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-slate-900">
                    Action Items
                  </p>
                  <p className="text-[11px] text-slate-500">
                    3 items · 1 completed
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {items.map((item) => (
                  <div
                    key={item.text}
                    className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <span
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${
                        item.done
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-300 text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                    <div className="flex-1">
                      <p
                        className={`text-sm font-medium ${
                          item.done
                            ? "text-slate-400 line-through"
                            : "text-slate-900"
                        }`}
                      >
                        {item.text}
                      </p>
                    </div>
                    <span
                      className={`hidden rounded-full px-2.5 py-1 text-[10px] font-semibold sm:inline-flex ${
                        ownerColor[item.owner]
                      }`}
                    >
                      {item.owner}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                      {item.due}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs text-slate-300">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Synced to your workspace — 2 to go
              </div>
            </div>
          </div>
        </FeatureVisual>
      </FeatureGrid>
    </section>
  );
}
