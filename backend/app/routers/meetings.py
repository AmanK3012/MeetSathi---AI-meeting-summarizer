import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import get_current_user
from app.db import get_db
from app.models import User
from app.repositories.meetings import MeetingRepository
from app.repositories.transcripts import TranscriptRepository
from app.repositories.transcript_chunks import TranscriptChunkRepository

router = APIRouter(prefix="/meetings", tags=["Meetings"])


@router.get("")
async def list_meetings(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> Any:
    """Fetch all meetings owned by the logged-in user."""
    meeting_repo = MeetingRepository(session)
    meetings = await meeting_repo.list_by_user(user.id)
    return {
        "meetings": [
            {
                "id": str(m.id),
                "title": m.title,
                "platform": m.platform.value if hasattr(m.platform, "value") else str(m.platform),
                "status": m.status.value if hasattr(m.status, "value") else str(m.status),
                "started_at": m.started_at.isoformat() if m.started_at else None,
                "ended_at": m.ended_at.isoformat() if m.ended_at else None,
            }
            for m in meetings
        ]
    }


@router.get("/{meeting_id}/transcript")
async def get_meeting_transcript(
    meeting_id: uuid.UUID,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> Any:
    """
    Fetch the full raw transcript and all transcript chunks associated with the meeting.
    Includes an authorization check to ensure the meeting belongs to the requesting user.
    """
    meeting_repo = MeetingRepository(session)
    meeting = await meeting_repo.get(meeting_id)

    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")

    if meeting.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this meeting")

    transcript_repo = TranscriptRepository(session)
    transcript = await transcript_repo.get_by_meeting(meeting_id)

    chunk_repo = TranscriptChunkRepository(session)
    chunks = await chunk_repo.list_by_meeting(meeting_id)
    
    # We need to map participant_id to name for the chunks
    # We can either eager load participant on chunk_repo.list_by_meeting, or we can fetch participants manually
    # Let's eager load or manually map it since chunks have participant relationship
    # Actually, we can just return the participant name directly by fetching participants
    from app.repositories.participants import ParticipantRepository
    participants = await ParticipantRepository(session).list_by_meeting(meeting_id)
    participant_map = {p.id: p.resolved_name or p.speaker_label for p in participants}

    chunk_data = []
    for chunk in chunks:
        chunk_data.append({
            "id": chunk.id,
            "participant_id": chunk.participant_id,
            "speaker": participant_map.get(chunk.participant_id, "Unknown"),
            "text": chunk.text,
            "start_time": chunk.start_time,
            "end_time": chunk.end_time,
        })

    # Sort chunks by start_time
    chunk_data.sort(key=lambda x: x["start_time"])

    return {
        "meeting_id": meeting_id,
        "title": meeting.title,
        "full_transcript": transcript.content if transcript else None,
        "chunks": chunk_data,
    }
