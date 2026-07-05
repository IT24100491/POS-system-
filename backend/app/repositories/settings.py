from typing import Optional
from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.settings import Settings
from app.repositories.base import BaseRepository

class SettingsRepository(BaseRepository[Settings]):
    def __init__(self, db: AsyncSession):
        super().__init__(Settings, db)

    async def get_settings(self) -> Optional[Settings]:
        query = select(Settings).limit(1)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()
