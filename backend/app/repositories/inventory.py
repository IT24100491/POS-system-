import uuid
from typing import List, Optional
from sqlalchemy.future import select
from sqlalchemy import desc
from sqlalchemy.orm import joinedload
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.inventory_log import InventoryLog
from app.repositories.base import BaseRepository

class InventoryRepository(BaseRepository[InventoryLog]):
    def __init__(self, db: AsyncSession):
        super().__init__(InventoryLog, db)

    async def get_logs_by_product(
        self,
        product_id: uuid.UUID,
        skip: int = 0,
        limit: int = 100
    ) -> List[InventoryLog]:
        query = (
            select(InventoryLog)
            .options(
                joinedload(InventoryLog.user),
                joinedload(InventoryLog.product)
            )
            .where(InventoryLog.product_id == product_id)
            .order_by(desc(InventoryLog.created_at))
            .offset(skip)
            .limit(limit)
        )
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_logs_multi(
        self,
        skip: int = 0,
        limit: int = 100
    ) -> List[InventoryLog]:
        query = (
            select(InventoryLog)
            .options(
                joinedload(InventoryLog.user),
                joinedload(InventoryLog.product)
            )
            .order_by(desc(InventoryLog.created_at))
            .offset(skip)
            .limit(limit)
        )
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_log_with_relations(self, log_id: uuid.UUID) -> Optional[InventoryLog]:
        query = (
            select(InventoryLog)
            .options(
                joinedload(InventoryLog.user),
                joinedload(InventoryLog.product)
            )
            .where(InventoryLog.id == log_id)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()
