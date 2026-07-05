from typing import List, Optional
from sqlalchemy.future import select
from sqlalchemy import or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.customer import Customer
from app.repositories.base import BaseRepository

class CustomerRepository(BaseRepository[Customer]):
    def __init__(self, db: AsyncSession):
        super().__init__(Customer, db)

    async def get_by_email(self, email: str) -> Optional[Customer]:
        query = select(Customer).where(Customer.email == email)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def search_customers(
        self,
        query_str: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Customer]:
        stmt = select(Customer)
        if query_str:
            search_pattern = f"%{query_str}%"
            stmt = stmt.where(
                or_(
                    Customer.name.ilike(search_pattern),
                    Customer.email.ilike(search_pattern),
                    Customer.phone.ilike(search_pattern)
                )
            )
        stmt = stmt.order_by(Customer.name).offset(skip).limit(limit)
        result = await self.db.execute(stmt)
        return list(result.scalars().all())
