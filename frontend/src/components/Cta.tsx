import { Link } from "react-router-dom";
import { ArrowRight, Lock, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/Reveal";
import { Serif } from "@/components/SectionHeader";
import { useAuth } from "@/context/AuthContext";

export function Cta() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="mx-auto max-w-7xl px-6 pb-24 pt-8 lg:pb-28">
      <Reveal>
        <div className="noise relative overflow-hidden rounded-[36px] bg-gradient-to-br from-brand-50 via-white to-brand-100/60 px-6 py-20 text-center shadow-soft-lg sm:px-16">
          <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(117,52,245,0.16),transparent)] blur-2xl" />
          <div className="pointer-events-none absolute -bottom-40 -right-24 h-[360px] w-[360px] rounded-full bg-[radial-gradient(closest-side,rgba(91,124,255,0.16),transparent)] blur-2xl" />

          <div className="relative mx-auto flex max-w-2xl flex-col items-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/25 bg-white/70 px-4 py-1.5 text-xs font-medium text-brand-700 backdrop-blur">
              <Lock className="h-3.5 w-3.5" />
              100% local · private by design
            </span>
            <h2 className="mt-7 text-balance text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Never take meeting notes
              <br />
              <Serif className="text-gradient">again.</Serif>
            </h2>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-slate-600">
              Install the extension, start a Google Meet, and let Meetसाथी do the
              listening. Free forever for personal use.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link to={isAuthenticated ? "/dashboard" : "/signup"}>
                <Button size="lg">
                  {isAuthenticated ? "Go to Dashboard" : "Start for free"}
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Button size="lg" variant="secondary">
                <Play className="h-4 w-4 fill-current" />
                Book a demo
              </Button>
            </div>
            <p className="mt-6 text-xs text-slate-400">
              No credit card required · Set up in 2 minutes
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
