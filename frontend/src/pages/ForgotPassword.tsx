import { useState, type FormEvent, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Serif } from "@/components/SectionHeader";

const inputStyles =
  "w-full rounded-xl border border-white/60 bg-white/60 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 backdrop-blur-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30";

function Field({
  label,
  icon,
  ...props
}: {
  label: string;
  icon: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-left">
      <span className="mb-1.5 block text-xs font-medium text-slate-600">{label}</span>
      <span className="relative block">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </span>
        <input {...props} className={cn(inputStyles, "pl-10")} />
      </span>
    </label>
  );
}

export function ForgotPassword() {
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cooldown > 0) return;
    
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setSuccess(res.message || "A reset email has been sent.");
      setCooldown(120); // 2 minutes
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Something went wrong");
      if (err instanceof ApiError && err.status === 429) {
        setCooldown(120); // 2 minutes if they hit rate limit
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(117,52,245,0.18),transparent)] blur-2xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[480px] w-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(91,124,255,0.16),transparent)] blur-2xl" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col items-center justify-center px-6 py-16">
        <Link
          to="/login"
          className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 text-sm font-medium text-slate-600 backdrop-blur-xl transition hover:bg-white hover:text-slate-900 sm:left-10 sm:top-10"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>

        <div className="noise relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/60 bg-gradient-to-b from-white/80 via-white/60 to-white/40 p-7 shadow-soft-lg backdrop-blur-2xl sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgba(117,52,245,0.28),transparent)] blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgba(91,124,255,0.24),transparent)] blur-2xl" />

          <div className="relative">
            <p className="text-center text-sm font-medium text-brand-700">
              Meetसाथी
            </p>
            <h1 className="mt-2 text-center text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Forgot <Serif className="text-gradient">password</Serif>
            </h1>
            <p className="mt-1.5 text-center text-sm text-slate-500">
              Enter your email to receive a password reset link.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
              <Field
                label="Email address"
                icon={<Mail className="h-4 w-4" />}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2.5 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2.5 text-xs text-emerald-700">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <Button type="submit" size="lg" className="mt-2 w-full" disabled={loading || cooldown > 0}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : cooldown > 0 ? (
                  `Try again in ${Math.floor(cooldown / 60)}:${(cooldown % 60).toString().padStart(2, '0')}`
                ) : (
                  <>
                    Send Reset Link
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
