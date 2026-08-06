import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setOAuthTokens } = useAuth();

  useEffect(() => {
    const access = searchParams.get("access_token");
    const refresh = searchParams.get("refresh_token");
    const error = searchParams.get("error");

    if (error) {
      navigate(`/login?error=${encodeURIComponent(error)}`, { replace: true });
      return;
    }

    if (access && refresh) {
      setOAuthTokens(access, refresh);
      navigate("/dashboard", { replace: true });
    } else {
      const timer = setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [searchParams, navigate, setOAuthTokens]);

  return (
    <div className="relative grid min-h-screen place-items-center overflow-x-clip px-6 bg-slate-950 text-slate-100">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(117,52,245,0.18),transparent)] blur-2xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[480px] w-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(91,124,255,0.16),transparent)] blur-2xl" />

      <div className="relative flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
        <p className="text-sm font-medium text-slate-300">
          Signing you in with Google…
        </p>
      </div>
    </div>
  );
}
