from typing import List, Optional
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Transcript
from app.repositories.base import BaseRepository


class TranscriptRepository(BaseRepository[Transcript]):
    model = Transcript

    def __init__(self, session: AsyncSession):
        super().__init__(session)

    async def get_by_meeting(self, meeting_id: uuid.UUID) -> Optional[Transcript]:
        """Fetch the transcript for a specific meeting."""
        stmt = select(Transcript).where(Transcript.meeting_id == meeting_id)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()
