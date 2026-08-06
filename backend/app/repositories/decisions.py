import uuid
from typing import List

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Decision
from app.repositories.base import BaseRepository


class DecisionRepository(BaseRepository[Decision]):
    model = Decision

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session)

    async def list_by_meeting(self, meeting_id: uuid.UUID, **kwargs) -> List[Decision]:  # type: ignore[override]
        return await super().list_by_meeting(
            meeting_id,
            order_by=Decision.timestamp.asc(),
            **kwargs,
        )
