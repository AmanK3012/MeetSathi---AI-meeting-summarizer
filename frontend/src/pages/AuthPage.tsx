import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth, type AuthMode } from "@/context/AuthContext";
import { ApiError, API_BASE } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Serif } from "@/components/SectionHeader";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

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

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { isAuthenticated, login, signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setSuccess(null);

    const authError = searchParams.get("error");
    if (authError === "email_exists") {
      setError("An account with this email already exists using password authentication.");
    } else if (authError === "google_auth_cancelled") {
      setError("Google authentication was cancelled.");
    } else if (authError) {
      setError("Google authentication failed. Please try again.");
    }
  }, [mode, searchParams]);

  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard", { replace: true });
  }, [isAuthenticated, navigate]);


  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const message = await signup(email.trim(), name.trim());
        setSuccess(message);
      } else {
        await login(email.trim(), password);
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Something went wrong");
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
          to="/"
          className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 text-sm font-medium text-slate-600 backdrop-blur-xl transition hover:bg-white hover:text-slate-900 sm:left-10 sm:top-10"
        >
          <ArrowLeft className="h-4 w-4" />
          Back home
        </Link>

        <div className="noise relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/60 bg-gradient-to-b from-white/80 via-white/60 to-white/40 p-7 shadow-soft-lg backdrop-blur-2xl sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgba(117,52,245,0.28),transparent)] blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgba(91,124,255,0.24),transparent)] blur-2xl" />

          <div className="relative">
            <p className="text-center text-sm font-medium text-brand-700">
              Meetसाथी
            </p>
            <h1 className="mt-2 text-center text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {mode === "signup" ? (
                <>
                  Create your <Serif className="text-gradient">account</Serif>
                </>
              ) : (
                <>
                  Welcome <Serif className="text-gradient">back</Serif>
                </>
              )}
            </h1>
            <p className="mt-1.5 text-center text-sm text-slate-500">
              {mode === "signup"
                ? "Start capturing smarter meetings in minutes."
                : "Sign in to continue to your meetings."}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl border border-white/60 bg-white/50 p-1 backdrop-blur-sm">
              {(["signup", "login"] as AuthMode[]).map((tab) => (
                <Link
                  key={tab}
                  to={tab === "signup" ? "/signup" : "/login"}
                  className={cn(
                    "rounded-xl px-4 py-2 text-center text-sm font-medium transition-all",
                    mode === tab
                      ? "bg-brand-600 text-white shadow-soft"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                  )}
                >
                  {tab === "signup" ? "Sign up" : "Sign in"}
                </Link>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
              {mode === "signup" && (
                <Field
                  label="Full name"
                  icon={<User className="h-4 w-4" />}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ada Lovelace"
                  autoComplete="name"
                  required
                />
              )}
              <Field
                label="Email"
                icon={<Mail className="h-4 w-4" />}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
              {mode === "login" && (
                <div className="flex flex-col gap-2">
                  <Field
                    label="Password"
                    icon={<Lock className="h-4 w-4" />}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                  {error === "Invalid password" && (
                    <Link
                      to={`/forgot-password?email=${encodeURIComponent(email)}`}
                      className="self-end text-xs font-medium text-brand-600 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
              )}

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

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {mode === "signup" ? "Create account" : "Sign in"}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-slate-400">
              <span className="h-px flex-1 bg-white/70" />
              or
              <span className="h-px flex-1 bg-white/70" />
            </div>

            <a
              href={`${API_BASE}/auth/google`}
              className="flex w-full items-center justify-center gap-3 rounded-full border border-slate-200/80 bg-white/80 px-4 py-3 text-sm font-medium text-slate-700 shadow-soft backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white hover:shadow-glow"
            >
              <GoogleIcon />
              Continue with Google
            </a>

            <p className="mt-6 text-center text-xs text-slate-500">
              {mode === "signup" ? (
                <>
                  Already have an account?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  New to Meetसाथी?{" "}
                  <Link
                    to="/signup"
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Create an account
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
