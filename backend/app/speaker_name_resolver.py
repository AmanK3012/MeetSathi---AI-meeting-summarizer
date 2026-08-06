"""
speaker_name_resolver.py

Resolves pyannote SPEAKER_XX labels to real participant names sourced
from Google Meet's DOM via the content script.

Architecture:
  SpeakerTimeline  - ordered log of (wall_clock_sec, participant_name)
  SpeakerMapping   - stable SPEAKER_XX → real_name dict with confidence
  SpeakerNameResolver - orchestrates timeline + mapping
"""

import logging
from dataclasses import dataclass, field
from typing import Optional
from app.config import config

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Data models
# ---------------------------------------------------------------------------

@dataclass
class SpeakerEvent:
    """A single DOM-observed speaker-change event."""
    participant_name: str
    timestamp_sec: float          # wall-clock seconds since epoch (from JS Date.now()/1000)


@dataclass
class MappingEntry:
    """One resolved mapping from a pyannote ID to a participant name."""
    real_name: str
    confidence: float


# ---------------------------------------------------------------------------
# SpeakerTimeline
# ---------------------------------------------------------------------------

class SpeakerTimeline:
    """
    Ordered log of speaker-change events received from the content script.
    Automatically deduplicates consecutive identical speakers.
    """

    def __init__(self):
        self._events: list[SpeakerEvent] = []

    def add_event(self, participant_name: str, timestamp_sec: float) -> bool:
        """
        Add a new speaker-change event.
        Returns True if the event was appended (not a duplicate).
        """
        if self._events and self._events[-1].participant_name == participant_name:
            # Suppress duplicate consecutive events
            return False

        self._events.append(SpeakerEvent(participant_name=participant_name,
                                         timestamp_sec=timestamp_sec))
        logger.info(f"Timeline updated: {participant_name} @ {timestamp_sec:.2f}s")
        return True

    def find_speaker_at(self, start_sec: float, end_sec: float) -> Optional[str]:
        """
        Given a diarization segment [start_sec, end_sec] (absolute wall-clock time),
        find the DOM speaker event that overlaps the most with that window.
        """
        if not self._events:
            return None

        abs_start = start_sec
        abs_end   = end_sec
        window_len = abs_end - abs_start

        if window_len <= 0:
            return None

        best_name: Optional[str] = None
        best_overlap: float = 0.0

        for i, ev in enumerate(self._events):
            # Each event "holds" from its timestamp until the next event's timestamp
            ev_start = ev.timestamp_sec
            ev_end   = (self._events[i + 1].timestamp_sec
                        if i + 1 < len(self._events)
                        else ev_start + config.SPEAKER_TIMELINE_WINDOW_SEC)

            # Compute overlap between [abs_start, abs_end] and [ev_start, ev_end]
            overlap_start = max(abs_start, ev_start)
            overlap_end   = min(abs_end,   ev_end)
            overlap = max(0.0, overlap_end - overlap_start)

            if overlap > best_overlap:
                best_overlap = overlap
                best_name = ev.participant_name

        # Compute confidence as the ratio of overlapping time to segment length
        confidence = best_overlap / window_len if window_len > 0 else 0.0

        if confidence >= config.SPEAKER_RESOLVER_CONFIDENCE_THRESHOLD:
            return best_name

        return None

    def reset(self):
        self._events.clear()


# ---------------------------------------------------------------------------
# SpeakerMapping
# ---------------------------------------------------------------------------

class SpeakerMapping:
    """
    Maintains a stable SPEAKER_XX → real_name mapping.
    Only updates a mapping if the new confidence is higher than the stored one.
    """

    def __init__(self):
        self._map: dict[str, MappingEntry] = {}

    def update(self, speaker_id: str, real_name: str, confidence: float) -> bool:
        """
        Propose a new mapping. Only accepted if it improves on the existing
        confidence level.
        Returns True if the mapping was updated.
        """
        existing = self._map.get(speaker_id)
        if existing is None or confidence > existing.confidence:
            self._map[speaker_id] = MappingEntry(real_name=real_name,
                                                 confidence=confidence)
            logger.info(f"Mapped {speaker_id} → {real_name} "
                        f"(confidence={confidence:.2f})")
            return True
        return False

    def resolve(self, speaker_id: str) -> Optional[str]:
        """Return the resolved real name, or None if no mapping exists."""
        entry = self._map.get(speaker_id)
        return entry.real_name if entry else None

    def get_any_known_name(self) -> Optional[str]:
        """
        Return the highest-confidence real name from any mapping entry.
        Useful when pyannote assigns a new SPEAKER_XX ID for a chunk
        but we already know who's been speaking.
        """
        if not self._map:
            return None
        best = max(self._map.values(), key=lambda e: e.confidence)
        return best.real_name

    def unique_names(self) -> set[str]:
        """Return the set of distinct real names across all mappings."""
        return {entry.real_name for entry in self._map.values()}

    def friendly_fallback(self, speaker_id: str) -> str:
        """
        Convert raw pyannote ID to a clean human-readable fallback.
        'SPEAKER_00' → 'Speaker 1', 'SPEAKER_01' → 'Speaker 2', etc.
        """
        try:
            idx = int(speaker_id.split("_")[-1])
            return f"Speaker {idx + 1}"
        except (ValueError, IndexError):
            return speaker_id

    def reset(self):
        self._map.clear()


# ---------------------------------------------------------------------------
# SpeakerNameResolver (main facade)
# ---------------------------------------------------------------------------

class SpeakerNameResolver:
    """
    Orchestrates SpeakerTimeline and SpeakerMapping to provide resolved
    speaker names to api.py.
    """

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.timeline = SpeakerTimeline()
            cls._instance.mapping  = SpeakerMapping()
            cls._instance._wall_clock_start: float = 0.0
            cls._instance._local_user_name: str = "Local User"
        return cls._instance

    # --- Called by /ws/speaker_events endpoint ---

    def record_event(self, participant_name: str, timestamp_sec: float):
        """Receive a DOM speaker-change event from the content script."""
        # Google Meet labels the local user as "You" or "You (Presentation)"
        if participant_name.lower().startswith("you"):
            participant_name = self._local_user_name

        self.timeline.add_event(participant_name, timestamp_sec)

    def set_session_start(self, wall_clock_start: float, local_user_name: str = "Local User"):
        """Store the wall-clock time when the audio session started and the local user's name."""
        self._wall_clock_start = wall_clock_start
        self._local_user_name = local_user_name

    # --- Called by /ws/transcribe endpoint ---

    def resolve(self, speaker_id: str, start_sec: float, end_sec: float) -> str:
        """
        Resolve a pyannote speaker label to a real name.

        1. Try to match from the DOM timeline first.
        2. If matched, update the mapping cache.
        3. If no timeline match, check the existing stable mapping for this ID.
        4. If pyannote assigned a new ID we haven't seen, but we only know
           one person so far, reuse that name (solo-speaker heuristic).
        5. Fall back to the local user name (we're capturing their mic).
        6. Last resort: 'Speaker N'.
        """
        # 1. Try the DOM timeline first — this is the most reliable source
        #    because it comes directly from Google Meet's active-speaker indicator.
        real_name = self.timeline.find_speaker_at(start_sec, end_sec)

        if real_name:
            # Update the mapping so future segments with the same speaker_id
            # can benefit from the cached result.
            confidence = 0.9
            self.mapping.update(speaker_id, real_name, confidence)
            logger.debug(f"Transcript updated: {speaker_id} → {real_name}")
            return real_name

        # 2. Check existing stable mapping (from earlier successful matches)
        cached = self.mapping.resolve(speaker_id)
        if cached:
            return cached

        # 3. Solo-speaker heuristic: pyannote processes each chunk
        #    independently and may assign a new SPEAKER_XX id each time.
        #    If we only know ONE real name so far, it's almost certainly
        #    the same person.
        known_names = self.mapping.unique_names()
        if len(known_names) == 1:
            only_name = next(iter(known_names))
            # Cache this mapping so future lookups are instant
            self.mapping.update(speaker_id, only_name, 0.7)
            logger.info(f"Solo-speaker heuristic: {speaker_id} → {only_name}")
            return only_name

        # 4. If we have any known name at all, prefer the best one over
        #    a generic "Speaker N" label.
        any_name = self.mapping.get_any_known_name()
        if any_name:
            self.mapping.update(speaker_id, any_name, 0.5)
            return any_name

        # 5. Fall back to the local user's name (we're capturing their mic,
        #    so if nobody else is identified, it's likely them).
        if self._wall_clock_start > 0 and self._local_user_name:
            self.mapping.update(speaker_id, self._local_user_name, 0.4)
            return self._local_user_name

        # 6. Last resort
        return self.mapping.friendly_fallback(speaker_id)

    def resolve_from_timeline(self, start_sec: float, end_sec: float) -> str:
        """
        Resolve a speaker name directly from the DOM timeline without
        relying on a pyannote speaker_id.  Used when diarization is disabled.

        1. Find the DOM speaker event that overlaps with the given time window.
        2. Fall back to the local user name if the timeline is empty but
           we know the session has started (the local user is likely speaking).
        3. Last resort: 'Speaker 1'.
        """
        real_name = self.timeline.find_speaker_at(start_sec, end_sec)
        if real_name:
            return real_name

        # If the timeline is empty but the session has started, the local user
        # is the most likely speaker (their mic is captured).
        if self._wall_clock_start > 0 and self._local_user_name:
            return self._local_user_name

        return "Speaker 1"

    def reset(self):
        """Reset state between meetings."""
        self.timeline.reset()
        self.mapping.reset()
        self._wall_clock_start = 0.0
        self._local_user_name = "Local User"
        logger.info("SpeakerNameResolver state reset.")


speaker_name_resolver = SpeakerNameResolver()
