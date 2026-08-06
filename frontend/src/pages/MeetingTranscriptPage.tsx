import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, type MeetingTranscript } from "@/lib/api";
import { ArrowLeft, User, Clock, FileText } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Background } from "@/components/Background";

function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function MeetingTranscriptPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, accessToken } = useAuth();
  const [data, setData] = useState<MeetingTranscript | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !isAuthenticated || !accessToken) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    api
      .getMeetingTranscript(id, accessToken)
      .then((res) => {
        if (isMounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.detail || "Failed to load transcript");
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id, isAuthenticated, accessToken]);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-slate-950 text-slate-100">
      <Background />
      <Navbar />

      <main className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Back Link */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition mb-6 group"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to Meetings
        </Link>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-teal-400 mb-4" />
            <p className="text-slate-400 text-sm">Loading transcript and speaker data...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-900/50 bg-red-950/20 p-6 text-red-400 max-w-lg mx-auto">
            <h3 className="font-semibold text-lg mb-1">Transcript Unavailable</h3>
            <p className="text-sm text-red-300/80 mb-4">{error}</p>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-lg bg-red-900/30 hover:bg-red-900/50 text-red-200 text-xs font-semibold transition inline-block"
            >
              Return to Dashboard
            </Link>
          </div>
        ) : (
          <div>
            {/* Title Header */}
            <div className="mb-8 border-b border-slate-800/80 pb-6">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
                {data?.title || "Meeting Transcript"}
              </h1>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-teal-400" /> {data?.chunks?.length || 0} transcript segments
                </span>
              </div>
            </div>

            {/* Transcript Chunks */}
            <div className="space-y-4">
              {data?.chunks && data.chunks.length > 0 ? (
                data.chunks.map((chunk) => (
                  <div
                    key={chunk.id}
                    className="flex gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/50 p-5 backdrop-blur-md transition hover:border-slate-700/80"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                      <User className="h-4 w-4" />
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-semibold text-white text-sm">
                          {chunk.speaker || "Unknown Speaker"}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-mono text-slate-400 bg-slate-800/60 px-2 py-0.5 rounded-md">
                          <Clock className="h-3 w-3 text-slate-500" />
                          {formatTimestamp(chunk.start_time)}
                        </span>
                      </div>

                      <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {chunk.text}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-3xl border border-slate-800/80 bg-slate-900/30 p-12 text-center text-slate-400 backdrop-blur-md">
                  No transcript entries recorded for this meeting session.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
