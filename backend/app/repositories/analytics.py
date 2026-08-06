import uuid
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import MeetingAnalytics
from app.repositories.base import BaseRepository


class AnalyticsRepository(BaseRepository[MeetingAnalytics]):
    model = MeetingAnalytics

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session)

    async def get_by_meeting(self, meeting_id: uuid.UUID) -> Optional[MeetingAnalytics]:
        result = await self.session.execute(
            select(MeetingAnalytics).where(
                MeetingAnalytics.meeting_id == meeting_id
            )
        )
        return result.scalar_one_or_none()
