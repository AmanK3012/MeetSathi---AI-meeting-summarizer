import uuid
from typing import List

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Summary, SummaryTypeEnum
from app.repositories.base import BaseRepository


class SummaryRepository(BaseRepository[Summary]):
    model = Summary

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session)

    async def list_by_meeting(self, meeting_id: uuid.UUID, **kwargs) -> List[Summary]:  # type: ignore[override]
        return await super().list_by_meeting(
            meeting_id,
            order_by=Summary.generated_at.asc(),
            **kwargs,
        )

    async def list_by_type(
        self, meeting_id: uuid.UUID, summary_type: SummaryTypeEnum
    ) -> List[Summary]:
        result = await self.session.execute(
            select(Summary)
            .where(
                Summary.meeting_id == meeting_id,
                Summary.summary_type == summary_type,
            )
            .order_by(Summary.generated_at.asc())
        )
        return list(result.scalars().all())
