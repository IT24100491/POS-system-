import uuid
from datetime import datetime
from typing import List, Optional
from sqlalchemy.future import select
from sqlalchemy import or_, and_, desc
from sqlalchemy.orm import selectinload, joinedload
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.order import Order, OrderItem
from app.models.customer import Customer
from app.repositories.base import BaseRepository

class OrderRepository(BaseRepository[Order]):
    def __init__(self, db: AsyncSession):
        super().__init__(Order, db)

    async def get_by_order_number(self, order_number: str) -> Optional[Order]:
        query = (
            select(Order)
            .options(
                joinedload(Order.customer),
                joinedload(Order.user),
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.payments)
            )
            .where(Order.order_number == order_number)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_order_with_details(self, id: uuid.UUID) -> Optional[Order]:
        query = (
            select(Order)
            .options(
                joinedload(Order.customer),
                joinedload(Order.user),
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.payments)
            )
            .where(Order.id == id)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def search_orders(
        self,
        query_str: Optional[str] = None,
        customer_id: Optional[uuid.UUID] = None,
        user_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Order]:
        stmt = (
            select(Order)
            .options(
                joinedload(Order.customer),
                joinedload(Order.user),
                selectinload(Order.items).selectinload(OrderItem.product),
                selectinload(Order.payments)
            )
        )
        filters = []
        
        if customer_id:
            filters.append(Order.customer_id == customer_id)
            
        if user_id:
            filters.append(Order.user_id == user_id)
            
        if status:
            filters.append(Order.status == status)
            
        if start_date:
            filters.append(Order.created_at >= start_date)
            
        if end_date:
            filters.append(Order.created_at <= end_date)
            
        if query_str:
            search_pattern = f"%{query_str}%"
            stmt = stmt.outerjoin(Order.customer)
            filters.append(
                or_(
                    Order.order_number.ilike(search_pattern),
                    Customer.name.ilike(search_pattern),
                    Customer.phone.ilike(search_pattern)
                )
            )
            
        if filters:
            stmt = stmt.where(and_(*filters))
            
        stmt = stmt.order_by(desc(Order.created_at)).offset(skip).limit(limit)
        result = await self.db.execute(stmt)
        return list(result.scalars().all())
