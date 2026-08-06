import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, type Meeting, ApiError } from "@/lib/api";
import { Calendar, Clock, Video, Search, LogOut, ArrowRight, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Background } from "@/components/Background";

export function DashboardPage() {
  const { isAuthenticated, accessToken, logout } = useAuth();
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    api
      .getMeetings(accessToken)
      .then((data) => {
        if (isMounted) {
          setMeetings(data.meetings || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          if (err instanceof ApiError && err.status === 401) {
            logout();
            navigate("/login", { replace: true });
          } else {
            setError(err?.detail || err?.message || "Failed to load meetings");
            setLoading(false);
          }
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, accessToken]);

  const filteredMeetings = meetings.filter((m) =>
    m.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-slate-950 text-slate-100">
      <Background />
      <Navbar />

      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Header section */}
        <div className="border-b border-slate-800/80 pb-8 mb-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
            <ShieldCheck className="h-4 w-4" /> Local Intelligence Dashboard
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Your Meetings
          </h1>
          <p className="mt-2 text-slate-400 text-sm sm:text-base">
            Review transcripts, speaker diarization, decisions, and topic breakdowns.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-teal-400 mb-4" />
            <p className="text-slate-400 text-sm">Fetching meetings from backend...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-900/50 bg-red-950/20 p-6 text-red-400 max-w-lg mx-auto">
            <h3 className="font-semibold text-lg mb-1">Unable to load meetings</h3>
            <p className="text-sm text-red-300/80 mb-4">{error}</p>
            <div className="flex gap-3">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-red-900/30 hover:bg-red-900/50 text-red-200 text-xs font-semibold transition"
              >
                Retry
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
              >
                Sign In Again
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* Search Bar */}
            <div className="relative mb-6 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search meetings by title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/50 transition"
              />
            </div>

            {filteredMeetings.length === 0 ? (
              <div className="rounded-3xl border border-slate-800/80 bg-slate-900/30 p-12 text-center backdrop-blur-md">
                <Video className="mx-auto h-12 w-12 text-slate-600 mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">
                  {searchQuery ? "No matching meetings found" : "No Saved Meetings Yet"}
                </h3>
                <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
                  {searchQuery
                    ? "Try adjusting your search query to find your meeting."
                    : "Join a Google Meet call and start recording with the Meetसाथी browser extension to view live transcripts and summaries here."}
                </p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredMeetings.map((m) => (
                  <Link
                    key={m.id}
                    to={`/meetings/${m.id}`}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 shadow-xl backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-teal-500/40 hover:shadow-teal-500/5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/20 bg-teal-500/10 px-2.5 py-0.5 text-xs font-medium text-teal-400">
                          <Video className="h-3 w-3" /> {m.platform || "Google Meet"}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-white group-hover:text-teal-300 transition line-clamp-2 mb-4">
                        {m.title || "Untitled Meeting"}
                      </h3>

                      <div className="space-y-2 text-xs text-slate-400">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-slate-500" />
                          <span>{new Date(m.started_at).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-slate-500" />
                          <span>{new Date(m.started_at).toLocaleTimeString(undefined, { timeStyle: "short" })}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs font-semibold text-teal-400 group-hover:text-teal-300">
                      <span>View Transcript</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
