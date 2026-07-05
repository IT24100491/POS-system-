import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.customer import CustomerRepository
from app.repositories.order import OrderRepository
from app.models.customer import Customer
from app.schemas.customer import CustomerCreate, CustomerUpdate

class CustomerService:
    def __init__(self, db: AsyncSession):
        self.customer_repo = CustomerRepository(db)
        self.order_repo = OrderRepository(db)

    async def create_customer(self, customer_in: CustomerCreate) -> Customer:
        if customer_in.email:
            existing = await self.customer_repo.get_by_email(customer_in.email)
            if existing:
                raise ValueError("Customer with this email already exists.")
        return await self.customer_repo.create(customer_in)

    async def update_customer(self, customer_id: uuid.UUID, customer_in: CustomerUpdate) -> Customer:
        customer = await self.customer_repo.get(customer_id)
        if not customer:
            raise ValueError("Customer not found.")
            
        update_data = customer_in.model_dump(exclude_unset=True)
        if "email" in update_data and update_data["email"] and update_data["email"] != customer.email:
            existing = await self.customer_repo.get_by_email(update_data["email"])
            if existing:
                raise ValueError("Customer with this email already exists.")
                
        return await self.customer_repo.update(customer, update_data)

    async def get_customer(self, customer_id: uuid.UUID) -> Optional[Customer]:
        return await self.customer_repo.get(customer_id)

    async def list_customers(self, query: Optional[str] = None, skip: int = 0, limit: int = 100) -> List[Customer]:
        return await self.customer_repo.search_customers(query_str=query, skip=skip, limit=limit)

    async def delete_customer(self, customer_id: uuid.UUID) -> Optional[Customer]:
        return await self.customer_repo.remove(customer_id)

    async def get_customer_purchase_history(self, customer_id: uuid.UUID, skip: int = 0, limit: int = 100):
        return await self.order_repo.search_orders(customer_id=customer_id, skip=skip, limit=limit)
