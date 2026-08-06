import { useEffect, useState, useRef, useMemo } from 'react'
import { useAudioRecorder } from './hooks/useAudioRecorder'
import { backendService } from './services/BackendService'
import type { ConnectionStatus, TranscriptSegment, Decision, Topic } from './services/BackendService'
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiCircle,
  FiClock,
  FiFileText,
  FiList,
  FiMic,
  FiMicOff,
  FiRefreshCw,
  FiSearch,
  FiStar,
  FiTarget,
  FiZap,
} from 'react-icons/fi'
import './App.css'

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '00:00'
  const total = Math.floor(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${String(h).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`
}

function speakerColor(name: string): string {
  const palette = [
    'from-violet-500 to-fuchsia-500',
    'from-sky-500 to-indigo-500',
    'from-emerald-500 to-teal-500',
    'from-amber-500 to-orange-500',
    'from-rose-500 to-pink-500',
    'from-cyan-500 to-blue-500',
  ]
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0
  return palette[Math.abs(h) % palette.length]
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function StatusDot({ status }: { status: ConnectionStatus }) {
  const config: Record<ConnectionStatus, { color: string; label: string; pulse: boolean }> = {
    Connected: { color: 'bg-emerald-500', label: 'Live', pulse: true },
    Connecting: { color: 'bg-amber-500', label: 'Connecting', pulse: true },
    Disconnected: { color: 'bg-slate-400', label: 'Standby', pulse: false },
    Error: { color: 'bg-rose-500', label: 'Error', pulse: false },
  }
  const c = config[status]
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
      <span className="relative grid h-2 w-2 place-items-center">
        <span className={`absolute inline-flex h-full w-full rounded-full ${c.color} opacity-60 ${c.pulse ? 'animate-ping' : ''}`} />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${c.color}`} />
      </span>
      {c.label}
    </span>
  )
}

function LiveWave() {
  return (
    <div className="flex h-5 items-end gap-[2px]">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="w-[2px] origin-bottom animate-wave rounded-full bg-violet-500/70"
          style={{
            height: `${6 + ((i * 13) % 16)}px`,
            animationDelay: `${(i % 7) * 0.08}s`,
          }}
        />
      ))}
    </div>
  )
}

function SpeakerAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const dims = size === 'lg' ? 'h-9 w-9 text-xs' : size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-7 w-7 text-[11px]'
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br text-white font-bold shadow-soft ${speakerColor(name)} ${dims}`}>
      {initials(name)}
    </span>
  )
}

function Pill({ children, color = 'violet', className = '' }: { children: React.ReactNode; color?: 'violet' | 'emerald' | 'amber' | 'rose' | 'sky'; className?: string }) {
  const tones: Record<string, string> = {
    violet: 'bg-violet-500/10 text-violet-700 border-violet-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-700 border-rose-500/20',
    sky: 'bg-sky-500/10 text-sky-700 border-sky-500/20',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${tones[color]} ${className}`}>
      {children}
    </span>
  )
}

function Sparkline() {
  return (
    <svg viewBox="0 0 80 24" className="h-6 w-20">
      <defs>
        <linearGradient id="spark" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8657ff" />
          <stop offset="100%" stopColor="#5b7cff" />
        </linearGradient>
      </defs>
      <path
        d="M2 18 L10 10 L18 14 L26 6 L34 12 L42 4 L50 10 L58 3 L66 9 L74 5"
        fill="none"
        stroke="url(#spark)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="opacity-90"
      />
      <circle cx="74" cy="5" r="2.5" fill="#8657ff" className="animate-pulse-dot" />
    </svg>
  )
}

function StatTile({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string | number; tone: 'violet' | 'emerald' | 'amber' | 'sky' }) {
  const tones: Record<string, string> = {
    violet: 'bg-violet-500/15 text-violet-700',
    emerald: 'bg-emerald-500/15 text-emerald-700',
    amber: 'bg-amber-500/15 text-amber-700',
    sky: 'bg-sky-500/15 text-sky-700',
  }
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/60 p-3 ring-1 ring-white/70">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}>{icon}</span>
      <div className="leading-tight">
        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  )
}

function App() {
  const { isRecording, startRecording, stopRecording, error: captureError } = useAudioRecorder()

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('Disconnected')
  const [segments, setSegments] = useState<TranscriptSegment[]>([])
  const [summary, setSummary] = useState<string>('')
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [backendError, setBackendError] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState<number>(0)
  const [transcriptSearch, setTranscriptSearch] = useState('')

  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const segmentRefs = useRef<{ [timeStr: string]: HTMLLIElement | null }>({})
  const startedAtRef = useRef<number | null>(null)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Recording elapsed timer
  useEffect(() => {
    if (isRecording) {
      startedAtRef.current = Date.now()
      setElapsed(0)
      tickRef.current = setInterval(() => {
        if (startedAtRef.current) {
          setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000))
        }
      }, 1000)
    } else {
      if (tickRef.current) {
        clearInterval(tickRef.current)
        tickRef.current = null
      }
    }
    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current)
        tickRef.current = null
      }
    }
  }, [isRecording])

  const handleTopicClick = (timeStr: string) => {
    const timeParts = timeStr.split(':').map(Number)
    const topicSeconds = (timeParts[0] * 3600) + (timeParts[1] * 60) + timeParts[2]
    let closestSeg: TranscriptSegment | null = null
    let minDiff = Infinity
    for (const seg of segments) {
      const diff = Math.abs(seg.start - topicSeconds)
      if (diff < minDiff) {
        minDiff = diff
        closestSeg = seg
      }
    }
    if (closestSeg) {
      const refKey = `seg-${closestSeg.start}`
      const el = segmentRefs.current[refKey] as HTMLElement | null
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.classList.add('ring-flash')
        setTimeout(() => el.classList.remove('ring-flash'), 2000)
      }
    }
  }

  // Periodically query the Google Meet tab for the active speaker and send
  // the result to the backend.  This is more reliable than relying on the
  // content script + background forwarding, because it's directly controlled
  // by the popup (which is open during recording).
  useEffect(() => {
    if (!isRecording) return

    let active = true
    const POLL_MS = 1500
    let localUserSent = false

    // One-time: detect the local user's name from Google Meet and send it
    const detectLocalUser = async () => {
      try {
        const tabs = await chrome.tabs.query({ url: 'https://meet.google.com/*' })
        if (tabs.length === 0) return
        const tabId = tabs[0].id
        if (tabId === undefined) return

        const results = await chrome.scripting.executeScript({
          target: { tabId },
          func: () => {
            // Strategy A: data-self-name attribute (some Meet versions)
            const selfEl = document.querySelector('[data-self-name]')
            if (selfEl) {
              const name = selfEl.getAttribute('data-self-name')?.trim()
              if (name && name.length > 1) return name
            }

            // Strategy B: The "You" label in a participant tile — the real name
            // is typically in the aria-label as "You (Real Name)" or nearby.
            const ariaEls = document.querySelectorAll('[aria-label]')
            for (const el of ariaEls) {
              const label = el.getAttribute('aria-label') || ''
              // Match "You" or "You (Bhavya Gandhi)" patterns
              const youMatch = label.match(/^You\s*\((.+?)\)/i)
              if (youMatch) return youMatch[1].trim()
            }

            // Strategy C: Google account profile name from the page
            // The account button usually has the user's name
            const profileBtn = document.querySelector('[aria-label*="Google Account"]')
            if (profileBtn) {
              const label = profileBtn.getAttribute('aria-label') || ''
              // "Google Account: Bhavya Gandhi"
              const m = label.match(/Google Account:\s*(.+)/i)
              if (m) return m[1].trim()
            }

            // Strategy D: Look for the self-video tile (often first [data-participant-id])
            // and extract the displayed name
            const selfTiles = document.querySelectorAll('[data-participant-id]')
            for (const tile of selfTiles) {
              const nameEl = tile.querySelector('span.notranslate') || tile.querySelector('span')
              const name = nameEl?.textContent?.trim()
              if (name && name.length > 1 && name.length < 80 && name !== 'You') {
                return name
              }
            }

            return null
          },
        })

        const localName = results?.[0]?.result
        if (localName && typeof localName === 'string') {
          console.log(`[Popup] Local user detected: ${localName}`)
          backendService.sendLocalUserName(localName)
          localUserSent = true
        }
      } catch (err) {
        console.debug('[Popup] Local user detection error:', err)
      }
    }

    // Attempt immediately and retry a few times if not found
    detectLocalUser()
    const localUserRetry = setInterval(() => {
      if (localUserSent || !active) {
        clearInterval(localUserRetry)
        return
      }
      detectLocalUser()
    }, 3000)

    const pollSpeaker = async () => {
      if (!active) return
      try {
        // Find the Google Meet tab
        const tabs = await chrome.tabs.query({ url: 'https://meet.google.com/*' })
        if (tabs.length === 0) return

        const tabId = tabs[0].id
        if (tabId === undefined) return

        // Execute a script in the tab that returns the active speaker name
        const results = await chrome.scripting.executeScript({
          target: { tabId },
          func: () => {
            // Strategy 1: aria-label "X is speaking"
            const ariaEls = document.querySelectorAll('[aria-label]')
            const ARIA_SPEAKING_RE = /^(?:(.+?) is speaking|Speaking:\s*(.+?))/i;
            for (const el of ariaEls) {
              const label = el.getAttribute('aria-label') || ''
              const m = label.match(ARIA_SPEAKING_RE)
              if (m) return (m[1] || m[2]).trim()
            }

            // Strategy 2: data-is-speaking attribute
            const speakingEls = document.querySelectorAll(
              '[data-is-speaking="true"], [data-is-dominant-speaker="true"], [data-self-is-speaking="true"]'
            )
            const NAME_SELECTORS = [
              'span.notranslate',
              '[jscontroller="sMwcOc"] span',
              'div[role="button"] span[aria-label]',
              '.zWGUib', '.KcIKyf', '.XEeIrf', '.Jsc6td', '.Gv1mKc', '.IsqQbb',
              'span'
            ];
            for (const el of speakingEls) {
              let nameEl = null;
              for (const sel of NAME_SELECTORS) {
                 nameEl = el.querySelector(sel);
                 if (nameEl && nameEl.textContent?.trim().length) break;
              }
              const name = nameEl?.textContent?.trim()
              if (name && name.length > 1 && name.length < 80) return name
            }

            // Strategy 3: participant tile with speaking indicator
            const tiles = document.querySelectorAll('[data-participant-id]')
            for (const tile of tiles) {
              if (tile.getAttribute('data-is-speaking') === 'true' ||
                  tile.getAttribute('data-is-dominant-speaker') === 'true') {
                let nameEl = null;
                for (const sel of NAME_SELECTORS) {
                   nameEl = tile.querySelector(sel);
                   if (nameEl && nameEl.textContent?.trim().length) break;
                }
                const name = nameEl?.textContent?.trim()
                if (name && name.length > 1 && name.length < 80) return name
              }
            }

            return null
          },
        })

        const speakerName = results?.[0]?.result
        if (speakerName && typeof speakerName === 'string') {
          const timestamp = Date.now() / 1000
          console.log(`[Popup] Active speaker: ${speakerName}`)
          backendService.sendSpeakerEvent(speakerName, timestamp)
        }
      } catch (err) {
        // Tab might not be accessible or scripting might fail
        console.debug('[Popup] Speaker poll error:', err)
      }
    }

    // Start polling
    pollSpeaker()
    const interval = setInterval(pollSpeaker, POLL_MS)

    return () => {
      active = false
      clearInterval(interval)
      clearInterval(localUserRetry)
    }
  }, [isRecording])

  useEffect(() => {
    const unsubStatus = backendService.onStatusChange(setConnectionStatus)
    const unsubSummary = backendService.onSummary(setSummary)

    const unsubDecision = backendService.onDecision((newDecisions) => {
      setDecisions(prev => [...prev, ...newDecisions])
    })

    const unsubTopic = backendService.onTopic((newTopics) => {
      setTopics(prev => [...prev, ...newTopics])
    })

    const unsubTranscript = backendService.onTranscript((newSegments) => {
      setSegments(prev => {
        const updated = [...prev]
        for (const seg of newSegments) {
          const last = updated[updated.length - 1]
          if (last && last.speaker === seg.speaker) {
            // Create a NEW object instead of mutating the existing one (React immutability)
            updated[updated.length - 1] = {
              ...last,
              text: last.text + ' ' + seg.text,
              end: Math.max(last.end, seg.end),
            }
          } else {
            updated.push({ ...seg })
          }
        }
        return updated
      })
    })
    const unsubError = backendService.onError(setBackendError)

    return () => {
      unsubStatus()
      unsubSummary()
      unsubDecision()
      unsubTopic()
      unsubTranscript()
      unsubError()
    }
  }, [])

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [segments])

  const startNewRecording = () => {
    setBackendError(null)
    setSegments([])
    setSummary('')
    setDecisions([])
    setTopics([])
    segmentRefs.current = {}
    startRecording()
  }

  const filteredSegments = useMemo(() => {
    if (!transcriptSearch.trim()) return segments
    const q = transcriptSearch.toLowerCase()
    return segments.filter(s =>
      s.text.toLowerCase().includes(q) || s.speaker.toLowerCase().includes(q)
    )
  }, [segments, transcriptSearch])

  const lastSpeaker = segments[segments.length - 1]?.speaker
  const totalWords = useMemo(
    () => segments.reduce((acc, s) => acc + s.text.split(/\s+/).filter(Boolean).length, 0),
    [segments]
  )

  return (
    <div className="min-h-screen w-[480px] px-5 pb-8 pt-6">
      {/* Header */}
      <header className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/Logo_New.png" alt="Meetसाथी Logo" className="h-10 w-10 object-contain drop-shadow-md" />
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Meetसाथी
              <span className="ml-1 text-violet-600" style={{ fontFamily: 'var(--font-serif)' }}>AI</span>
            </h1>
            <p className="text-[11px] text-slate-500">Live meeting intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur ${isRecording ? 'text-rose-600' : 'text-slate-500'}`}>
            {isRecording ? (
              <>
                <span className="relative grid h-2 w-2 place-items-center">
                  <span className="absolute h-full w-full rounded-full bg-rose-500 opacity-70 animate-ping" />
                  <span className="relative h-2 w-2 rounded-full bg-rose-500" />
                </span>
                REC
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                Idle
              </>
            )}
          </span>
        </div>
      </header>

      {/* Status bar */}
      <div className="glass mb-4 rounded-2xl px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiActivity className="h-4 w-4 text-violet-600" />
            <div className="leading-tight">
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Backend</p>
              <StatusDot status={connectionStatus} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FiClock className="h-4 w-4 text-slate-500" />
            <div className="leading-tight text-right">
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Elapsed</p>
              <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{formatTime(elapsed)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Errors */}
      {(captureError || backendError) && (
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-rose-700 animate-fade-up">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="text-xs leading-relaxed">
            {captureError && <div><span className="font-semibold">Capture:</span> {captureError}</div>}
            {backendError && <div><span className="font-semibold">Backend:</span> {backendError}</div>}
          </div>
        </div>
      )}

      {/* Controls */}
      {!isRecording ? (
        <button
          type="button"
          onClick={startNewRecording}
          className="group relative mb-5 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-soft-lg transition-all hover:shadow-glow active:scale-[0.98]"
        >
          <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          <FiMic className="h-4 w-4" />
          Start Recording
        </button>
      ) : (
        <button
          type="button"
          onClick={stopRecording}
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 px-5 py-3.5 text-sm font-semibold text-white shadow-soft-lg transition-all active:scale-[0.98]"
        >
          <FiMicOff className="h-4 w-4" />
          Stop Recording
        </button>
      )}

      {/* Stat tiles */}
      <div className="mb-5 grid grid-cols-3 gap-2">
        <StatTile icon={<FiFileText className="h-4 w-4" />} label="Words" value={totalWords.toLocaleString()} tone="violet" />
        <StatTile icon={<FiZap className="h-4 w-4" />} label="Topics" value={topics.length} tone="sky" />
        <StatTile icon={<FiTarget className="h-4 w-4" />} label="Decisions" value={decisions.length} tone="emerald" />
      </div>

      {/* Summary */}
      <section className="glass mb-4 overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-violet-500/15 bg-gradient-to-r from-violet-500/10 to-transparent px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-500/15 text-violet-700">
              <FiFileText className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-slate-900">Meeting Summary</h3>
          </div>
          <Sparkline />
        </div>
        <div className="px-4 py-4 text-[13px] leading-relaxed text-slate-700">
          {summary ? (
            <p className="whitespace-pre-wrap">{summary}</p>
          ) : (
            <div className="flex items-center gap-3 text-slate-400">
              <LiveWave />
              <span className="italic">Summary will appear after ~60 seconds of speech.</span>
            </div>
          )}
        </div>
      </section>

      {/* Topics */}
      <section className="glass mb-4 overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-amber-500/15 bg-gradient-to-r from-amber-500/10 to-transparent px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-500/15 text-amber-700">
              <FiList className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-slate-900">Topics</h3>
            {topics.length > 0 && <Pill color="amber">{topics.length}</Pill>}
          </div>
        </div>
        <div className="max-h-44 overflow-y-auto px-4 py-3">
          {topics.length === 0 ? (
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <FiRefreshCw className="h-3.5 w-3.5 animate-spin" />
              <span className="italic">Detecting topic shifts…</span>
            </div>
          ) : (
            <ul className="space-y-2">
              {topics.map((t, idx) => (
                <li
                  key={idx}
                  onClick={() => handleTopicClick(t.start)}
                  className="group cursor-pointer rounded-xl border border-white/60 bg-white/60 p-3 transition-all hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] font-semibold text-slate-900">{t.title}</p>
                    <Pill color="amber">{t.start} → {t.end}</Pill>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Decisions */}
      <section className="glass mb-4 overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-emerald-500/15 bg-gradient-to-r from-emerald-500/10 to-transparent px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-500/15 text-emerald-700">
              <FiCheckCircle className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-slate-900">Decisions</h3>
            {decisions.length > 0 && <Pill color="emerald">{decisions.length}</Pill>}
          </div>
        </div>
        <div className="max-h-44 overflow-y-auto px-4 py-3">
          {decisions.length === 0 ? (
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <FiStar className="h-3.5 w-3.5" />
              <span className="italic">Listening for decisions…</span>
            </div>
          ) : (
            <ul className="space-y-2">
              {decisions.map((dec, idx) => (
                <li key={idx} className="rounded-xl border border-white/60 bg-white/60 p-3">
                  <div className="flex items-start gap-2">
                    <FiCheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <p className="text-[13px] font-medium leading-relaxed text-slate-800">{dec.decision}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-5">
                    <Pill color="emerald">{dec.timestamp}</Pill>
                    <Pill color="violet">{(dec.confidence * 100).toFixed(0)}% confidence</Pill>
                    {dec.participants.slice(0, 2).map((p, i) => (
                      <Pill key={i} color="sky">{p}</Pill>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Transcript */}
      <section className="glass overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/70 bg-gradient-to-r from-slate-100/70 to-transparent px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-900/10 text-slate-700">
              <FiActivity className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-slate-900">
              {isRecording ? 'Live Transcript' : 'Transcript'}
            </h3>
            {isRecording && lastSpeaker && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-rose-600">
                <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-rose-500" />
                {lastSpeaker}
              </span>
            )}
          </div>
          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search…"
              value={transcriptSearch}
              onChange={e => setTranscriptSearch(e.target.value)}
              className="w-32 rounded-full border border-white/70 bg-white/80 py-1 pl-7 pr-3 text-xs text-slate-700 placeholder:text-slate-400 outline-none transition focus:w-44 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
        </div>
        <div className="scroll-fade-mask max-h-80 overflow-y-auto px-4 py-4">
          {filteredSegments.length === 0 ? (
            <div className="grid place-items-center gap-2 py-8 text-center">
              {segments.length === 0 ? (
                <>
                  <FiCircle className="h-6 w-6 text-slate-300" />
                  <p className="text-sm italic text-slate-400">
                    {isRecording ? 'Listening for speech…' : 'No transcript yet.'}
                  </p>
                </>
              ) : (
                <>
                  <FiSearch className="h-5 w-5 text-slate-300" />
                  <p className="text-sm italic text-slate-400">No matches for "{transcriptSearch}"</p>
                </>
              )}
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredSegments.map((seg) => (
                <li
                  key={`${seg.start}-${seg.speaker}`}
                  ref={(el) => { segmentRefs.current[`seg-${seg.start}`] = el }}
                  className="flex items-start gap-3 rounded-xl p-2 transition-all hover:bg-white/50"
                >
                  <SpeakerAvatar name={seg.speaker} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[12px] font-semibold text-slate-900">{seg.speaker}</p>
                      <span className="font-mono text-[10px] tabular-nums text-slate-400">
                        {formatTime(seg.start)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-slate-700">{seg.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div ref={transcriptEndRef} />
        </div>
        {isRecording && segments.length > 0 && (
          <div className="flex items-center gap-2 border-t border-white/60 bg-white/40 px-4 py-2">
            <LiveWave />
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Streaming locally · Whisper + Pyannote
            </span>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="mt-5 flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          100% local · private
        </span>
        <span>Meetसाथी v1.0</span>
      </footer>
    </div>
  )
}

export default App
