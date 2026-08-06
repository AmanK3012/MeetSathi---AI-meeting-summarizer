/**
 * content.ts
 *
 * Injected into every https://meet.google.com/* tab.
 *
 * Responsibilities:
 *  1. Start SpeakerTracker to observe DOM speaker changes.
 *  2. Send speaker events to the background script via chrome.runtime.sendMessage.
 */

import { speakerTracker } from './services/SpeakerTracker';

console.log('Meetसाथी: Content script loaded');

function sendEvent(participantName: string, timestamp: number): void {
  chrome.runtime.sendMessage({
    type: 'SPEAKER_EVENT',
    participantName,
    timestamp
  }).catch(err => {
    console.debug('[Content] Could not send message to background (it might be inactive):', err);
  });
}

// --- Bootstrap ---

/**
 * Start the SpeakerTracker.  Google Meet is a React SPA, so the DOM may not
 * be fully hydrated when the content script first runs.  We retry every
 * 1 s until we find at least one participant name element, or give up
 * after 30 s.
 */
function startTrackerWithRetry(attempt: number = 0): void {
  const MAX_ATTEMPTS = 30;
  const RETRY_MS = 1000;

  // Check if the Meet UI has rendered participant names yet
  const hasNames = document.querySelector('span.notranslate') ??
                   document.querySelector('[data-participant-id]') ??
                   document.querySelector('[jscontroller="sMwcOc"]');

  if (hasNames || attempt >= MAX_ATTEMPTS) {
    if (attempt >= MAX_ATTEMPTS && !hasNames) {
      console.warn('[Content] No participant names found after 30 s. Starting tracker anyway.');
    } else {
      console.log(`[Content] Meet DOM ready (attempt ${attempt + 1}). Starting SpeakerTracker.`);
    }
    speakerTracker.start();
    speakerTracker.onSpeakerChange(({ participantName, timestamp }) => {
      console.log(`[Content] Speaker → ${participantName} @ ${timestamp.toFixed(2)}s`);
      sendEvent(participantName, timestamp);
    });
  } else {
    // Retry in 1 second
    setTimeout(() => startTrackerWithRetry(attempt + 1), RETRY_MS);
  }
}

// Start checking immediately, and also on window load as a fallback
startTrackerWithRetry();
window.addEventListener('load', () => {
  // Give Meet's React app a moment to hydrate
  setTimeout(() => {
    // Only start if not already started
    if (!speakerTracker.isRunning()) {
      startTrackerWithRetry(15); // Start from a later attempt since load already fired
    }
  }, 2000);
});

// Clean up on page unload (e.g., user leaves the meeting)
window.addEventListener('beforeunload', () => {
  speakerTracker.stop();
});