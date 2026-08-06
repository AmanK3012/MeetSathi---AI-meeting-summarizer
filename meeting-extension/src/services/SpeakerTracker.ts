/**
 * SpeakerTracker.ts
 *
 * Uses MutationObserver to watch Google Meet's DOM for active-speaker changes.
 *
 * Speaking detection strategy (layered, most-reliable first):
 *   1. aria-label "X is speaking" anywhere in DOM (most reliable)
 *   2. data-is-speaking / data-is-dominant-speaker attribute on any element
 *   3. Participant tile with speaking indicator (border/glow class change)
 *   4. Most recently mutated name chip (proximity heuristic)
 *   5. Periodic poll every 1.5 s as safety net
 */

export interface SpeakerChangeEvent {
  participantName: string;
  /** Seconds since the Unix epoch (Date.now() / 1000) */
  timestamp: number;
}

type SpeakerChangeCallback = (event: SpeakerChangeEvent) => void;

// ---------------------------------------------------------------------------
// Selectors — broad and resilient to Google Meet DOM changes
// ---------------------------------------------------------------------------

/** Name spans — try multiple known selectors. */
const NAME_SELECTORS = [
  'span.notranslate',                          // inside name chips
  '[jscontroller="sMwcOc"] span',              // jscontroller wrapper
  'div[role="button"] span[aria-label]',        // tile name labels
  '[data-participant-id] span:not([class*="icon"])', // inside participant tiles
  '.zWGUib',                                   // Common Google Meet name class
  '.KcIKyf',                                   // Another common name class
  '.XEeIrf',
  '.Jsc6td',
  '.Gv1mKc',
  '.IsqQbb',
  '[data-self-name]',                          // Self participant name attribute
];

/** Speaking indicator attributes tried in order. */
const SPEAKING_ATTRS = [
  'data-is-speaking',
  'data-is-dominant-speaker',
  'data-self-is-speaking',
];

/** aria-label pattern: "Bhavya Gandhi is speaking" or "Speaking: Bhavya Gandhi" */
const ARIA_SPEAKING_RE = /^(?:(.+?) is speaking|Speaking:\s*(.+?))/i;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Query all elements matching any of the given selectors. */
function queryAll(selectors: string[]): Element[] {
  const results: Element[] = [];
  for (const sel of selectors) {
    document.querySelectorAll(sel).forEach(el => {
      if (!results.includes(el)) results.push(el);
    });
  }
  return results;
}

/** Extract a clean name string from an element. */
function extractName(el: Element | null): string | null {
  if (!el) return null;
  const text = el.textContent?.trim();
  if (text && text.length > 1 && text.length < 80) return text;
  return null;
}

/** Get all visible participant names. */
function getAllVisibleNames(): string[] {
  const names: string[] = [];
  for (const el of queryAll(NAME_SELECTORS)) {
    const name = extractName(el);
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

/**
 * Attempt to read the active speaker from the DOM.
 * Returns the participant name string, or null if undetermined.
 */
function detectActiveSpeakerFromDOM(): string | null {
  // Strategy 1 — aria-label "X is speaking" (most reliable)
  const allElements = document.querySelectorAll('[aria-label]');
  for (const el of allElements) {
    const label = el.getAttribute('aria-label') ?? '';
    const m = ARIA_SPEAKING_RE.exec(label);
    if (m) return (m[1] || m[2]).trim();
  }

  // Strategy 2 — attribute-based speaking indicators on any element
  for (const attr of SPEAKING_ATTRS) {
    const el = document.querySelector(`[${attr}="true"]`);
    if (el) {
      // Try to find a name within this element or its children
      const name = extractName(el) ??
        extractName(el.querySelector('span.notranslate')) ??
        extractName(el.querySelector('[aria-label]')) ??
        null;
      if (name) return name;

      // Look for a name span inside the speaking tile
      for (const sel of NAME_SELECTORS) {
        const nameEl = el.querySelector(sel);
        const name = extractName(nameEl);
        if (name) return name;
      }
    }
  }

  // Strategy 3 — participant tiles with speaking indicator
  for (const tile of document.querySelectorAll('[data-participant-id]')) {
    for (const attr of SPEAKING_ATTRS) {
      if (tile.getAttribute(attr) === 'true') {
        for (const sel of NAME_SELECTORS) {
          const nameEl = tile.querySelector(sel);
          const name = extractName(nameEl);
          if (name) return name;
        }
      }
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// SpeakerTracker
// ---------------------------------------------------------------------------

export class SpeakerTracker {
  private _callbacks: Set<SpeakerChangeCallback> = new Set();
  private _lastSpeaker: string | null = null;
  private _observer: MutationObserver | null = null;
  private _debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private _pollTimer: ReturnType<typeof setInterval> | null = null;
  private readonly DEBOUNCE_MS = 200;
  private readonly POLL_MS = 1500;

  // Track the last DOM-mutation time per name-chip, keyed by name string.
  // When no explicit speaker attribute exists, the most recently mutated name
  // chip is the best guess for who is speaking.
  private _lastMutatedName: string | null = null;
  private _lastMutationTime = 0;

  onSpeakerChange(cb: SpeakerChangeCallback): () => void {
    this._callbacks.add(cb);
    return () => this._callbacks.delete(cb);
  }

  start(): void {
    if (this._observer) return;

    this._observer = new MutationObserver((mutations) => {
      // Track which name chip was closest to a mutation
      for (const mutation of mutations) {
        const target = mutation.target as Element;
        // Walk up to find a name element near the mutation
        let cur: Element | null = target instanceof Element ? target : null;
        for (let i = 0; i < 10 && cur; i++) {
          // Check if this element or its children contain a name
          for (const sel of NAME_SELECTORS) {
            const nameEl = cur.matches?.(sel) ? cur : cur.querySelector?.(sel) ?? null;
            if (nameEl) {
              const name = extractName(nameEl);
              if (name) {
                this._lastMutatedName = name;
                this._lastMutationTime = Date.now();
                break;
              }
            }
          }
          if (this._lastMutationTime === Date.now()) break;
          cur = cur.parentElement;
        }
      }

      // Debounce the actual detection
      if (this._debounceTimer) clearTimeout(this._debounceTimer);
      this._debounceTimer = setTimeout(() => this._detect(), this.DEBOUNCE_MS);
    });

    this._observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: [
        'data-is-speaking',
        'data-is-dominant-speaker',
        'data-self-is-speaking',
        'aria-label',
        'class',
        'style',
      ],
      childList: true,
    });

    // Periodic poll as a safety net when mutations alone are insufficient
    this._pollTimer = setInterval(() => this._detect(), this.POLL_MS);

    console.log('[SpeakerTracker] Observer started.');
    this._detect(); // initial sweep
  }

  stop(): void {
    this._observer?.disconnect();
    this._observer = null;
    if (this._debounceTimer) clearTimeout(this._debounceTimer);
    if (this._pollTimer) clearInterval(this._pollTimer);
    this._pollTimer = null;
    console.log('[SpeakerTracker] Observer stopped.');
  }

  /** Returns true if the tracker is currently observing the DOM. */
  isRunning(): boolean {
    return this._observer !== null;
  }

  // -------------------------------------------------------------------------

  private _detect(): void {
    // 1. Try explicit DOM speaking indicator first
    let name = detectActiveSpeakerFromDOM();

    // 2. Fall back to most recently mutated name chip (within 3 s)
    if (!name && this._lastMutatedName && (Date.now() - this._lastMutationTime) < 3000) {
      name = this._lastMutatedName;
    }

    // 3. If still nothing but we now see ONLY one participant name, assume it's them
    if (!name) {
      const visible = getAllVisibleNames();
      if (visible.length === 1) name = visible[0];
    }

    if (!name || name === this._lastSpeaker) return;

    this._lastSpeaker = name;
    const event: SpeakerChangeEvent = {
      participantName: name,
      timestamp: Date.now() / 1000,
    };
    console.log(`[SpeakerTracker] Active speaker → ${name}`);
    this._callbacks.forEach(cb => cb(event));
  }
}

export const speakerTracker = new SpeakerTracker();