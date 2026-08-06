import uuid
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Meeting, MeetingStatusEnum
from app.repositories.base import BaseRepository


class MeetingRepository(BaseRepository[Meeting]):
    model = Meeting

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session)

    async def list_by_user(
        self, user_id: uuid.UUID | str, *, limit: Optional[int] = None
    ) -> List[Meeting]:
        if isinstance(user_id, str):
            try:
                user_id = uuid.UUID(user_id)
            except (ValueError, TypeError):
                return []
        stmt = (
            select(Meeting)
            .where(Meeting.user_id == user_id)
            .order_by(Meeting.started_at.desc())
        )
        if limit is not None:
            stmt = stmt.limit(limit)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def set_status(
        self, meeting_id: uuid.UUID, status: MeetingStatusEnum
    ) -> Optional[Meeting]:
        meeting = await self.get(meeting_id)
        if meeting is None:
            return None
        meeting.status = status
        await self.session.commit()
        await self.session.refresh(meeting)
        return meeting

    async def end_meeting(
        self, meeting_id: uuid.UUID, ended_at
    ) -> Optional[Meeting]:
        meeting = await self.get(meeting_id)
        if meeting is None:
            return None
        meeting.ended_at = ended_at
        meeting.status = MeetingStatusEnum.completed
        await self.session.commit()
        await self.session.refresh(meeting)
        return meeting
