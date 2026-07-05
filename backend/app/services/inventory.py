import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.inventory import InventoryRepository
from app.repositories.product import ProductRepository
from app.models.inventory_log import InventoryLog
from app.schemas.inventory_log import StockAdjustment

class InventoryService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.inventory_repo = InventoryRepository(db)
        self.product_repo = ProductRepository(db)

    async def adjust_stock(self, adjustment: StockAdjustment, user_id: uuid.UUID) -> InventoryLog:
        product = await self.product_repo.get(adjustment.product_id)
        if not product:
            raise ValueError("Product not found.")
            
        prev_stock = product.stock
        new_stock = prev_stock + adjustment.quantity
        
        if new_stock < 0:
            raise ValueError(f"Cannot adjust stock to negative value. Current: {prev_stock}, Requested adjustment: {adjustment.quantity}")
            
        product.stock = new_stock
        self.db.add(product)
        
        # Decide log type
        log_type = "stock_adjustment"
        if adjustment.quantity > 0:
            log_type = "stock_inflow"
            
        log_data = {
            "product_id": product.id,
            "change_quantity": adjustment.quantity,
            "previous_stock": prev_stock,
            "new_stock": new_stock,
            "type": log_type,
            "reason": adjustment.reason,
            "user_id": user_id
        }
        log = await self.inventory_repo.create(log_data)
        await self.db.commit()
        return await self.inventory_repo.get_log_with_relations(log.id)

    async def get_product_logs(
        self,
        product_id: uuid.UUID,
        skip: int = 0,
        limit: int = 100
    ) -> List[InventoryLog]:
        return await self.inventory_repo.get_logs_by_product(product_id, skip=skip, limit=limit)

    async def get_all_logs(self, skip: int = 0, limit: int = 100) -> List[InventoryLog]:
        return await self.inventory_repo.get_logs_multi(skip=skip, limit=limit)
