import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, Lock } from "lucide-react";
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

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_\-+=\[\]{};':"\\|,.<>/?`~]).{8,}$/;

export function SetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const isValid = PASSWORD_REGEX.test(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("Link expired, request a new one");
      return;
    }
    if (!isValid) {
      setError("Password does not meet requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await api.setPassword(token, password);
      // Pass a state message to login page
      navigate("/login", { state: { successMessage: "Password set successfully. Please sign in." }, replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setError("Link expired, request a new one");
      } else {
        setError(err instanceof ApiError ? err.detail : "Something went wrong");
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
              Set your <Serif className="text-gradient">password</Serif>
            </h1>
            <p className="mt-1.5 text-center text-sm text-slate-500">
              Choose a strong password to secure your account.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
              <Field
                label="New Password"
                icon={<Lock className="h-4 w-4" />}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
              <Field
                label="Confirm Password"
                icon={<Lock className="h-4 w-4" />}
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />

              <div className="mt-2 rounded-xl border border-white/60 bg-white/50 p-3 text-xs text-slate-600">
                <p className="mb-1 font-medium">Password must contain:</p>
                <ul className="list-inside list-disc space-y-0.5 opacity-80">
                  <li>At least 8 characters</li>
                  <li>One uppercase & one lowercase letter</li>
                  <li>One number & one special character</li>
                </ul>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2.5 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" size="lg" className="mt-2 w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Set Password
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
