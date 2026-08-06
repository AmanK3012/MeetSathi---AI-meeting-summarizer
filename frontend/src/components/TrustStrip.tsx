import { motion } from "framer-motion";
import { companies } from "@/data/content";
import { Reveal } from "@/components/Reveal";

export function TrustStrip() {
  return (
    <section className="border-y border-slate-200/60 bg-white/40 py-14 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <p className="text-center text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
            Trusted by focused teams at
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
            {companies.map((name, i) => (
              <motion.span
                key={name}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.6 }}
                className="text-lg font-semibold tracking-tight text-slate-400 transition-colors hover:text-slate-600"
              >
                {name}
              </motion.span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
