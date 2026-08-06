/**
 * background.ts
 *
 * Runs as a Chrome Extension Service Worker.
 * Bypasses Google Meet's Content Security Policy by maintaining the WebSocket
 * connection to the backend and proxying messages from the content script.
 *
 * Manifest V3 service workers are ephemeral — they can be terminated after
 * ~30 s of inactivity.  We use two strategies to keep the worker alive and
 * ensure speaker events are not lost:
 *   1. A 25-second setInterval keepalive ping.
 *   2. An event buffer that queues messages while the WebSocket is
 *      reconnecting, then flushes them once the connection is restored.
 */

const BACKEND_URL = 'ws://localhost:8000/ws/speaker_events';
const RECONNECT_DELAY_MS = 2000;
const KEEPALIVE_INTERVAL_MS = 25000;

let ws: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let keepaliveTimer: ReturnType<typeof setInterval> | null = null;

// Buffer for speaker events that arrive while the WebSocket is disconnected.
const eventBuffer: Array<{ participantName: string; timestamp: number }> = [];
const MAX_BUFFER = 200;

function connect(): void {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return;
  }

  console.log('[Background] Connecting speaker events WebSocket…');
  ws = new WebSocket(BACKEND_URL);

  ws.onopen = () => {
    console.log('[Background] Speaker events WebSocket connected.');
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    // Flush any buffered events
    if (eventBuffer.length > 0) {
      console.log(`[Background] Flushing ${eventBuffer.length} buffered speaker events.`);
      while (eventBuffer.length > 0) {
        const evt = eventBuffer.shift()!;
        ws!.send(JSON.stringify(evt));
      }
    }
  };

  ws.onerror = (err) => {
    console.warn('[Background] Speaker events WebSocket error:', err);
  };

  ws.onclose = () => {
    console.warn('[Background] Speaker events WebSocket closed. Reconnecting...');
    ws = null;
    scheduleReconnect();
  };
}

function scheduleReconnect(): void {
  if (!reconnectTimer) {
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, RECONNECT_DELAY_MS);
  }
}

/**
 * Keep the service worker alive by periodically checking the WebSocket state.
 * Chrome MV3 terminates workers after ~30 s of inactivity; this ping prevents
 * that as long as a meeting tab is open.
 */
function startKeepalive(): void {
  if (keepaliveTimer) return;
  keepaliveTimer = setInterval(() => {
    if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
      connect();
    }
  }, KEEPALIVE_INTERVAL_MS);
}

// Ensure connection starts when service worker spins up
connect();
startKeepalive();

// Listen for messages from content.ts
chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
  if (message && message.type === 'SPEAKER_EVENT') {
    const payload = {
      participantName: message.participantName,
      timestamp: message.timestamp,
    };

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    } else {
      // Buffer the event; it will be flushed when the WebSocket reconnects.
      if (eventBuffer.length < MAX_BUFFER) {
        eventBuffer.push(payload);
      }
      // Try to connect so future events aren't lost
      connect();
    }
  }
  // Return false (not async) — we handle the message synchronously
  return false;
});