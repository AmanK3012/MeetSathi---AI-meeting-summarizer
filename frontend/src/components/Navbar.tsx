import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { navLinks } from "@/data/content";
import { useAuth } from "@/context/AuthContext";
import writtenLogoPng from "@/data/WrittenLogo.png";

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("flex items-center", className)}>
      <img src={writtenLogoPng} alt="Meetसाथी" className="h-12 object-contain" />
    </Link>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { isAuthenticated, logout, user, avatarUrl } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <div
        className={cn(
          "mx-auto flex max-w-6xl items-center justify-between rounded-full px-5 py-3 transition-all duration-500",
          scrolled
            ? "glass-deep border border-slate-800/60 shadow-xl"
            : "border border-transparent bg-transparent"
        )}
      >
        <Logo />

        <nav className="hidden items-center gap-1 md:flex">
          <Link
            to="/dashboard"
            className="rounded-full px-4 py-2 text-sm font-semibold text-teal-400 transition-colors hover:bg-teal-500/10 hover:text-teal-300"
          >
            Dashboard
          </Link>
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-900/40 hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>


        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 rounded-full border border-slate-800/80 bg-slate-900/80 px-2 py-1 text-slate-200 shadow-sm backdrop-blur-md">
                <img
                  src={avatarUrl}
                  alt={user?.name || "User Avatar"}
                  className="h-7 w-7 rounded-full object-cover border border-teal-500/50 shadow-inner"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || user?.email || "User")}&background=0D9488&color=fff&rounded=true&bold=true`;
                  }}
                />
                <span className="text-xs font-semibold text-slate-200 max-w-[130px] truncate pr-1">
                  {user?.name || user?.email?.split("@")[0] || "Account"}
                </span>
              </div>
              <Button size="sm" variant="ghost" onClick={logout} className="rounded-full text-slate-300 hover:bg-rose-950/40 hover:text-rose-300 transition-colors">
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          ) : (
            <Link
              to="/signup"
              className={buttonVariants({ size: "sm" })}
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <button
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
          className="grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white/70 text-slate-700 md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="glass-deep mx-auto mt-3 max-w-6xl rounded-3xl p-4 md:hidden"
          >
            <nav className="flex flex-col gap-1">
              <Link
                to="/dashboard"
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 text-sm font-semibold text-teal-400 transition-colors hover:bg-slate-900/5"
              >
                Dashboard
              </Link>
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-2xl px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-900/5"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            {isAuthenticated ? (
              <div className="mt-3 flex flex-col gap-2 pt-2 border-t border-slate-800/60">
                <div className="flex items-center gap-3 px-3 py-2 rounded-2xl bg-slate-900/60 border border-slate-800/80">
                  <img
                    src={avatarUrl}
                    alt={user?.name || "User Avatar"}
                    className="h-8 w-8 rounded-full object-cover border border-teal-500/50"
                  />
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-xs font-semibold text-slate-200 truncate">
                      {user?.name || "Account"}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">
                      {user?.email}
                    </span>
                  </div>
                </div>
                <Button
                  className="w-full justify-center rounded-2xl"
                  variant="secondary"
                  onClick={() => {
                    setOpen(false);
                    logout();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </div>
            ) : (
              <Link
                to="/signup"
                onClick={() => setOpen(false)}
                className={cn(buttonVariants({ size: "default" }), "mt-3 w-full rounded-2xl")}
              >
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
