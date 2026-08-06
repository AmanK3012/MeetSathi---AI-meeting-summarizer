import asyncio
import logging
import json
import time
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.audio_utils import parse_audio_chunk, save_audio_chunk, cleanup_audio_chunk
from app.auth.utils import decode_token
from app.config import config
from app.db import AsyncSessionLocal
from app.db_helpers import (
    get_or_create_default_user,
    get_or_create_participant,
)
from app.models import User, PlatformEnum, MeetingStatusEnum, SummaryTypeEnum
from app.repositories.meetings import MeetingRepository
from app.repositories.transcript_chunks import TranscriptChunkRepository
from app.repositories.summaries import SummaryRepository
from app.repositories.decisions import DecisionRepository
from app.repositories.topics import TopicRepository
from app.repositories.analytics import AnalyticsRepository
from app.repositories.participants import ParticipantRepository
from app.repositories.action_items import ActionItemRepository
from app.repositories.transcripts import TranscriptRepository
from app.diarization_service import diarization_service
from app.summarizer_service import summarizer_service
from app.decision_service import decision_service
# from app.topic_segmentation_service import topic_segmentation_service
from app.speaker_name_resolver import speaker_name_resolver
from app.whisper_service import whisper_service

logger = logging.getLogger(__name__)

router = APIRouter()

# How many seconds of audio to buffer before processing (Diarization needs context)
BUFFER_DURATION = 5.0


def parse_timestamp_seconds(value) -> float:
    """Convert "HH:MM:SS" or a numeric seconds value to a float of seconds."""
    if isinstance(value, (int, float)):
        return float(value)
    try:
        h, m, s = str(value).split(":")
        return int(h) * 3600 + int(m) * 60 + float(s)
    except Exception:
        return 0.0


# ---------------------------------------------------------------------------
# DB session context manager (WebSocket doesn't get a Depends() session)
# ---------------------------------------------------------------------------

@asynccontextmanager
async def db_session() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise


# ---------------------------------------------------------------------------
# Speaker events WebSocket  (content script → backend)
# ---------------------------------------------------------------------------

@router.websocket("/ws/speaker_events")
async def websocket_speaker_events(websocket: WebSocket):
    """
    Receives DOM speaker-change events from the content script.
    Payload: { "participantName": str, "timestamp": float (seconds since epoch) }
    """
    await websocket.accept()
    logger.info("Speaker events WebSocket connected")

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                event = json.loads(raw)
                name = event.get("participantName", "").strip()
                ts   = float(event.get("timestamp", 0.0))

                if name and ts > 0:
                    speaker_name_resolver.record_event(name, ts)
            except (json.JSONDecodeError, ValueError) as e:
                logger.warning(f"Speaker event parse error: {e}")
    except WebSocketDisconnect:
        logger.info("Speaker events WebSocket disconnected.")
    except Exception as e:
        logger.error(f"Speaker events WebSocket error: {e}")


# ---------------------------------------------------------------------------
# Main transcription WebSocket  (popup → backend)
# ---------------------------------------------------------------------------

@router.websocket("/ws/transcribe")
async def websocket_transcribe(websocket: WebSocket, token: Optional[str] = Query(None)):
    await websocket.accept()
    logger.info("WebSocket connection established")

    # --- DB state for this WebSocket session ---
    meeting_id = None
    participant_cache: dict = {}  # speaker_label -> participant_id

    try:
        async with db_session() as session:
            user = None
            if token:
                try:
                    payload = decode_token(token)
                    if payload.get("type") == "access":
                        uid = payload.get("sub")
                        if uid:
                            user_uuid = uuid.UUID(str(uid))
                            res = await session.execute(select(User).where(User.id == user_uuid))
                            user = res.scalar_one_or_none()
                except Exception as token_err:
                    logger.warning(f"Failed to authenticate WebSocket token: {token_err}")

            if not user:
                user = await get_or_create_default_user(session)

            local_user_name = user.name
            
        async with db_session() as session:
            meeting_repo = MeetingRepository(session)
            meeting = await meeting_repo.create(
                {
                    "user_id": user.id,
                    "title": "Google Meet Recording",
                    "started_at": datetime.utcnow(),
                    "platform": PlatformEnum.google_meet,
                    "status": MeetingStatusEnum.recording,
                }
            )
            meeting_id = meeting.id
            logger.info("Meeting created in DB: %s", meeting_id)
            
        # Record session start for wall-clock alignment
        wall_clock_start = time.time()
        speaker_name_resolver.reset()
        speaker_name_resolver.set_session_start(wall_clock_start, local_user_name=local_user_name)
        # topic_segmentation_service.reset_state()
        
    except Exception as e:
        logger.error("Failed to create meeting row (DB unavailable?): %s", e)
        meeting_id = None
        
        # Fallback if DB fails
        wall_clock_start = time.time()
        speaker_name_resolver.reset()
        speaker_name_resolver.set_session_start(wall_clock_start)
        # topic_segmentation_service.reset_state()

    last_chunk_wall_clock = time.time()  # wall-clock time when last chunk was received

    # Cumulative transcript for summarization
    cumulative_transcript = ""
    last_summary_time = time.time()
    current_summary = ""

    # Windowed transcript for decisions
    decision_transcript_window = ""
    decision_participants = set()
    last_decision_time = time.time()

    # Windowed transcript for topics
    topic_transcript_window = ""
    last_topic_time = time.time()

    try:
        while True:
            # The WebSocket receives both binary (audio chunks) and text
            # (speaker events forwarded from the content script via the popup).
            # We use receive() to distinguish the message type.
            message = await websocket.receive()

            # --- Handle text messages (speaker events from the popup) ---
            if message.get("text"):
                try:
                    event = json.loads(message["text"])
                    if event.get("type") == "SPEAKER_EVENT":
                        name = event.get("participantName", "").strip()
                        ts = float(event.get("timestamp", 0.0))
                        if name and ts > 0:
                            speaker_name_resolver.record_event(name, ts)
                            logger.info(f"Speaker event received via /ws/transcribe: {name} @ {ts:.2f}s")
                    elif event.get("type") == "SET_LOCAL_USER":
                        local_name = event.get("name", "").strip()
                        if local_name:
                            speaker_name_resolver.set_session_start(
                                wall_clock_start, local_user_name=local_name
                            )
                            logger.info(f"Local user name set to: {local_name}")
                except (json.JSONDecodeError, ValueError) as e:
                    logger.warning(f"Text message parse error: {e}")
                continue

            # --- Handle binary messages (audio chunks) ---
            data = message.get("bytes")
            if not data:
                continue

            chunk_wall_clock = time.time()

            try:
                audio_np = await asyncio.to_thread(parse_audio_chunk, bytes(data))

                # Run Diarization (skipped if disabled for speed; gracefully
                # falls back to SPEAKER_00 if model unavailable)
                diarization_segments = []
                if config.ENABLE_DIARIZATION:
                    try:
                        diarization_segments = await asyncio.to_thread(diarization_service.diarize, audio_np)
                    except Exception as diar_err:
                        logger.warning(f"Diarization failed (falling back to DOM-only): {diar_err}")
                        diarization_segments = []

                # Run Whisper Transcription
                transcription_results = await asyncio.to_thread(whisper_service.transcribe, audio_np)

                # Wall-clock start of this chunk for speaker name alignment.
                # Use actual elapsed time since the last chunk was received
                # (instead of hardcoding 5.0) so it stays accurate if the
                # extension's CHUNK_MS changes.
                chunk_duration = chunk_wall_clock - last_chunk_wall_clock
                buffer_wall_clock_start = chunk_wall_clock - chunk_duration
                last_chunk_wall_clock = chunk_wall_clock  # update for next iteration

                # Meeting-relative offset: seconds from recording start to the
                # beginning of this chunk.  Whisper timestamps are relative to
                # the chunk (0–5 s); adding this offset makes them cumulative
                # across the entire meeting so the frontend timeline is correct.
                meeting_offset = buffer_wall_clock_start - wall_clock_start
                if meeting_offset < 0:
                    meeting_offset = 0.0

                # Merge Diarization and Transcription
                merged_segments = []
                segment_rows = []

                for t_seg in transcription_results:
                    midpoint = (t_seg["start"] + t_seg["end"]) / 2.0
                    raw_speaker_id = "SPEAKER_00"

                    # Match whisper segment to a diarization speaker (if available)
                    for d_seg in diarization_segments:
                        if d_seg["start"] <= midpoint <= d_seg["end"]:
                            raw_speaker_id = d_seg["speaker"]
                            break

                    # Resolve speaker label → real name using DOM timeline.
                    # When diarization is disabled, use resolve_from_timeline
                    # which attributes speech directly from the DOM active-
                    # speaker indicator without needing pyannote speaker IDs.
                    if config.ENABLE_DIARIZATION and diarization_segments:
                        resolved_name = speaker_name_resolver.resolve(
                            speaker_id=raw_speaker_id,
                            start_sec=t_seg["start"] + buffer_wall_clock_start,
                            end_sec=t_seg["end"]   + buffer_wall_clock_start,
                        )
                    else:
                        resolved_name = speaker_name_resolver.resolve_from_timeline(
                            start_sec=t_seg["start"] + buffer_wall_clock_start,
                            end_sec=t_seg["end"]   + buffer_wall_clock_start,
                        )

                    # Cumulative (meeting-relative) timestamps
                    cum_start = t_seg["start"] + meeting_offset
                    cum_end   = t_seg["end"]   + meeting_offset

                    if t_seg["text"]:
                        merged_segments.append({
                            "speaker": resolved_name,
                            "start": cum_start,
                            "end": cum_end,
                            "text": t_seg["text"]
                        })

                        segment_rows.append({
                            "speaker_label": raw_speaker_id,
                            "resolved_name": resolved_name,
                            "text": t_seg["text"],
                            "start_time": cum_start,
                            "end_time": cum_end,
                        })

                        # Append to transcript buffers using resolved name
                        formatted_text = f"{resolved_name}: {t_seg['text']} "
                        cumulative_transcript += formatted_text
                        decision_transcript_window += formatted_text
                        topic_transcript_window += formatted_text
                        decision_participants.add(resolved_name)

                # ------------------ DB WRITES (transcript chunks) ------------------
                if meeting_id and segment_rows:
                    try:
                        async with db_session() as session:
                            chunk_repo = TranscriptChunkRepository(session)
                            for seg in segment_rows:
                                label = seg["speaker_label"]
                                pid = participant_cache.get(label)
                                if pid is None:
                                    participant = await get_or_create_participant(
                                        session,
                                        meeting_id,
                                        label,
                                        seg["resolved_name"],
                                    )
                                    pid = participant.id
                                    participant_cache[label] = pid
                                await chunk_repo.create(
                                    {
                                        "meeting_id": meeting_id,
                                        "participant_id": pid,
                                        "text": seg["text"],
                                        "start_time": seg["start_time"],
                                        "end_time": seg["end_time"],
                                    }
                                )
                    except Exception as e:
                        logger.error("DB write (transcript_chunks) failed: %s", e)

                # ------------------ SUMMARY ------------------
                new_summary_text = None
                if time.time() - last_summary_time >= config.SUMMARY_INTERVAL_SECONDS:
                    logger.info("Summary interval reached. Generating summary...")
                    candidate = await asyncio.to_thread(summarizer_service.summarize, cumulative_transcript)
                    if candidate and candidate != current_summary:
                        current_summary = candidate
                        new_summary_text = candidate
                    last_summary_time = time.time()

                # ------------------ DECISIONS ------------------
                detected_decisions = []
                if time.time() - last_decision_time >= config.DECISION_INTERVAL_SECONDS:
                    logger.info("Decision interval reached. Detecting decisions...")
                    elapsed = time.time() - wall_clock_start
                    timestamp_str = str(timedelta(seconds=int(elapsed)))

                    decision = await asyncio.to_thread(
                        decision_service.detect_decisions,
                        transcript_chunk=decision_transcript_window,
                        participants=list(decision_participants),
                        timestamp_str=timestamp_str
                    )
                    if decision:
                        detected_decisions.append(decision)

                    decision_transcript_window = ""
                    decision_participants = set()
                    last_decision_time = time.time()

                # ------------------ TOPICS (Disabled temporarily) ------------------
                detected_topics = []

                # ------------------ DB WRITES (summary / decisions / topics) ------------------
                if meeting_id:
                    try:
                        async with db_session() as session:
                            if new_summary_text:
                                summary_repo = SummaryRepository(session)
                                await summary_repo.create(
                                    {
                                        "meeting_id": meeting_id,
                                        "content": new_summary_text,
                                        "summary_type": SummaryTypeEnum.rolling,
                                    }
                                )

                            if detected_decisions:
                                decision_repo = DecisionRepository(session)
                                for d in detected_decisions:
                                    await decision_repo.create(
                                        {
                                            "meeting_id": meeting_id,
                                            "content": d.get("decision") or d.get("content") or "",
                                            "participants": d.get("participants") or list(decision_participants),
                                            "timestamp": parse_timestamp_seconds(d.get("timestamp")),
                                        }
                                    )

                            if detected_topics:
                                topic_repo = TopicRepository(session)
                                for t in detected_topics:
                                    await topic_repo.create(
                                        {
                                            "meeting_id": meeting_id,
                                            "title": t.get("title", ""),
                                            "summary": t.get("summary", ""),
                                            "start_time": parse_timestamp_seconds(t.get("start")),
                                            "end_time": parse_timestamp_seconds(t.get("end")) if t.get("end") else None,
                                        }
                                    )
                    except Exception as e:
                        logger.error("DB write (summary/decisions/topics) failed: %s", e)

                # Emit response
                if merged_segments or current_summary or detected_decisions or detected_topics:
                    response = {
                        "segments": merged_segments,
                        "summary": current_summary
                    }
                    if detected_decisions:
                        response["decisions"] = detected_decisions
                    if detected_topics:
                        response["topics"] = detected_topics

                    await websocket.send_text(json.dumps(response))

            except Exception as e:
                import traceback
                err_detail = traceback.format_exc()
                logger.error(f"Processing error: {err_detail}")
                await websocket.send_text(json.dumps({"error": f"Processing error: {str(e)}"}))

    except WebSocketDisconnect:
        logger.info("WebSocket disconnected.")
    except Exception as e:
        logger.error(f"WebSocket connection error: {e}")
    finally:
        # ------------------ ON MEETING END: close meeting + compute analytics ------------------
        if meeting_id is not None:
            try:
                async with db_session() as session:
                    meeting_repo = MeetingRepository(session)
                    await meeting_repo.end_meeting(meeting_id, datetime.utcnow())

                    # Save full raw transcript
                    if cumulative_transcript:
                        transcript_repo = TranscriptRepository(session)
                        await transcript_repo.create(
                            {
                                "meeting_id": meeting_id,
                                "content": cumulative_transcript.strip(),
                            }
                        )

                    # Compute analytics from DB state
                    chunk_repo = TranscriptChunkRepository(session)
                    decision_repo = DecisionRepository(session)
                    action_repo = ActionItemRepository(session)
                    topic_repo = TopicRepository(session)
                    analytics_repo = AnalyticsRepository(session)

                    chunks = await chunk_repo.list_by_meeting(meeting_id)
                    decisions_rows = await decision_repo.list_by_meeting(meeting_id)
                    topics_rows = await topic_repo.list_by_meeting(meeting_id)
                    action_rows = await action_repo.list_by_meeting(meeting_id)

                    # Build participant_id -> resolved_name map (avoids async lazy-load)
                    participant_name_map: dict = {}
                    participants = await ParticipantRepository(session).list_by_meeting(meeting_id)
                    for p in participants:
                        participant_name_map[p.id] = p.resolved_name or p.speaker_label

                    total_duration = 0.0
                    if chunks:
                        total_duration = max(
                            (c.end_time for c in chunks), default=0.0
                        )

                    speaker_talk_time: dict = {}
                    word_count = 0
                    for c in chunks:
                        dur = max(0.0, c.end_time - c.start_time)
                        name = participant_name_map.get(c.participant_id, "Unknown")
                        speaker_talk_time[name] = speaker_talk_time.get(name, 0.0) + dur
                        word_count += len((c.text or "").split())

                    await analytics_repo.create(
                        {
                            "meeting_id": meeting_id,
                            "total_duration": total_duration,
                            "speaker_talk_time": speaker_talk_time,
                            "word_count": word_count,
                            "topic_count": len(topics_rows),
                            "decision_count": len(decisions_rows),
                            "action_item_count": len(action_rows),
                        }
                    )
                    logger.info("Meeting %s ended; analytics written.", meeting_id)
            except Exception as e:
                logger.error("Failed to finalize meeting/analytics: %s", e)
