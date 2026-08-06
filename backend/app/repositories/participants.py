import uuid
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Participant
from app.repositories.base import BaseRepository


class ParticipantRepository(BaseRepository[Participant]):
    model = Participant

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session)

    async def get_by_speaker_label(
        self, meeting_id: uuid.UUID, speaker_label: str
    ) -> Optional[Participant]:
        result = await self.session.execute(
            select(Participant).where(
                Participant.meeting_id == meeting_id,
                Participant.speaker_label == speaker_label,
            )
        )
        return result.scalar_one_or_none()

    async def list_by_meeting(self, meeting_id: uuid.UUID, **kwargs) -> List[Participant]:  # type: ignore[override]
        return await super().list_by_meeting(meeting_id, **kwargs)
