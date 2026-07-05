import uuid
from typing import List, Optional
from sqlalchemy.future import select
from sqlalchemy import or_, and_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.product import Product
from app.repositories.base import BaseRepository

class ProductRepository(BaseRepository[Product]):
    def __init__(self, db: AsyncSession):
        super().__init__(Product, db)

    async def get_by_sku(self, sku: str) -> Optional[Product]:
        query = select(Product).where(Product.sku == sku)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_by_barcode(self, barcode: str) -> Optional[Product]:
        query = select(Product).where(Product.barcode == barcode)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def search_products(
        self,
        query_str: Optional[str] = None,
        category_id: Optional[uuid.UUID] = None,
        low_stock: Optional[bool] = None,
        is_active: Optional[bool] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Product]:
        stmt = select(Product).options(selectinload(Product.category))
        filters = []
        
        if is_active is not None:
            filters.append(Product.is_active == is_active)
            
        if category_id:
            filters.append(Product.category_id == category_id)
            
        if low_stock:
            filters.append(Product.stock <= Product.low_stock_threshold)
            
        if query_str:
            search_pattern = f"%{query_str}%"
            filters.append(
                or_(
                    Product.name.ilike(search_pattern),
                    Product.sku.ilike(search_pattern),
                    Product.barcode.ilike(search_pattern)
                )
            )
            
        if filters:
            stmt = stmt.where(and_(*filters))
            
        stmt = stmt.order_by(Product.name).offset(skip).limit(limit)
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_product_with_category(self, product_id: uuid.UUID) -> Optional[Product]:
        stmt = select(Product).options(selectinload(Product.category)).where(Product.id == product_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def remove(self, id: uuid.UUID) -> Optional[Product]:
        db_obj = await self.get_product_with_category(id)
        if db_obj:
            await self.db.delete(db_obj)
            await self.db.commit()
        return db_obj
