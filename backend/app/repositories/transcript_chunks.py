import uuid
from typing import List

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import TranscriptChunk
from app.repositories.base import BaseRepository


class TranscriptChunkRepository(BaseRepository[TranscriptChunk]):
    model = TranscriptChunk

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session)

    async def list_by_meeting_ordered(  # type: ignore[override]
        self, meeting_id: uuid.UUID
    ) -> List[TranscriptChunk]:
        result = await self.session.execute(
            select(TranscriptChunk)
            .where(TranscriptChunk.meeting_id == meeting_id)
            .order_by(TranscriptChunk.start_time.asc())
        )
        return list(result.scalars().all())

    async def list_by_meeting(self, meeting_id: uuid.UUID, **kwargs) -> List[TranscriptChunk]:  # type: ignore[override]
        return await super().list_by_meeting(
            meeting_id,
            order_by=TranscriptChunk.start_time.asc(),
            **kwargs,
        )
