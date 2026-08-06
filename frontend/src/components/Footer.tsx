import { Github, Linkedin, Twitter, Youtube } from "lucide-react";
import { Logo } from "@/components/Navbar";

const columns = [
  {
    title: "Product",
    links: ["Live Transcription", "AI Summary", "Decisions", "Action Items", "Topic Timeline", "Meeting Search"],
  },
  {
    title: "Company",
    links: ["About", "Blog", "Careers", "Press kit"],
  },
  {
    title: "Resources",
    links: ["Documentation", "API reference", "Changelog", "Community"],
  },
  {
    title: "Legal",
    links: ["Privacy", "Terms", "Security", "GDPR"],
  },
];

const socials = [
  { icon: Twitter, label: "Twitter" },
  { icon: Linkedin, label: "LinkedIn" },
  { icon: Github, label: "GitHub" },
  { icon: Youtube, label: "YouTube" },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200/60 bg-white/50 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-500">
              Private, local AI meeting intelligence. Every meeting captured,
              summarized, and searchable — on your machine, not the cloud.
            </p>
            <div className="mt-6 flex items-center gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href="#top"
                  aria-label={s.label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white/70 text-slate-500 transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:text-brand-700"
                >
                  <s.icon className="h-4.5 w-4.5" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((col) => (
              <div key={col.title}>
                <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {col.title}
                </h4>
                <ul className="mt-4 space-y-3">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#top"
                        className="text-sm text-slate-600 transition-colors hover:text-brand-700"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-slate-200/70 pt-8 sm:flex-row">
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Meetसाथी, Inc. All rights reserved.
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-400">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-emerald-500/15">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            All systems local · 99.9% uptime
          </p>
        </div>
      </div>
    </footer>
  );
}
