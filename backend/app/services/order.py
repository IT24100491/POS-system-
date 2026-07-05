import uuid
import random
from datetime import datetime
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.order import OrderRepository
from app.repositories.product import ProductRepository
from app.repositories.inventory import InventoryRepository
from app.models.order import Order, OrderItem
from app.models.payment import Payment

class OrderService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.order_repo = OrderRepository(db)
        self.product_repo = ProductRepository(db)
        self.inventory_repo = InventoryRepository(db)

    async def _generate_order_number(self) -> str:
        date_str = datetime.utcnow().strftime("%Y%m%d")
        rand_suffix = "".join(str(random.randint(0, 9)) for _ in range(4))
        order_no = f"ORD-{date_str}-{rand_suffix}"
        
        # Verify uniqueness
        existing = await self.order_repo.get_by_order_number(order_no)
        if existing:
            return await self._generate_order_number()
        return order_no

    async def create_order(self, order_in, user_id: uuid.UUID) -> Order:
        order_number = await self._generate_order_number()
        
        db_order = Order(
            order_number=order_number,
            customer_id=order_in.customer_id,
            user_id=user_id,
            subtotal=order_in.subtotal,
            tax_rate=order_in.tax_rate,
            tax_amount=order_in.tax_amount,
            discount_amount=order_in.discount_amount,
            total=order_in.total,
            status="completed"
        )
        self.db.add(db_order)
        await self.db.flush()
        
        for item in order_in.items:
            product = await self.product_repo.get(item.product_id)
            if not product:
                raise ValueError(f"Product with ID {item.product_id} not found.")
                
            if not product.is_active:
                raise ValueError(f"Product '{product.name}' is inactive.")
                
            if product.stock < item.quantity:
                raise ValueError(f"Insufficient stock for product '{product.name}'. Available: {product.stock}, Requested: {item.quantity}")
                
            item_subtotal = item.unit_price * item.quantity
            item_total = item_subtotal - item.discount_amount
            
            db_item = OrderItem(
                order_id=db_order.id,
                product_id=item.product_id,
                quantity=item.quantity,
                unit_price=item.unit_price,
                subtotal=item_subtotal,
                discount_amount=item.discount_amount,
                total=item_total
            )
            self.db.add(db_item)
            
            # Deduct stock
            prev_stock = product.stock
            product.stock -= item.quantity
            self.db.add(product)
            
            # Log stock deduct
            log_data = {
                "product_id": product.id,
                "change_quantity": -item.quantity,
                "previous_stock": prev_stock,
                "new_stock": product.stock,
                "type": "order_sale",
                "reason": f"Sold {item.quantity} units in Order {order_number}",
                "user_id": user_id
            }
            await self.inventory_repo.create(log_data)
            
        # Create Payment
        db_payment = Payment(
            order_id=db_order.id,
            payment_method=order_in.payment_method,
            amount_paid=order_in.amount_paid,
            change_amount=order_in.change_amount
        )
        self.db.add(db_payment)
        
        await self.db.commit()
        
        return await self.order_repo.get_order_with_details(db_order.id)

    async def refund_order(self, order_id: uuid.UUID, user_id: uuid.UUID) -> Order:
        order = await self.order_repo.get_order_with_details(order_id)
        if not order:
            raise ValueError("Order not found.")
            
        if order.status == "refunded":
            raise ValueError("Order is already refunded.")
            
        order.status = "refunded"
        self.db.add(order)
        
        for item in order.items:
            product = await self.product_repo.get(item.product_id)
            if product:
                prev_stock = product.stock
                product.stock += item.quantity
                self.db.add(product)
                
                log_data = {
                    "product_id": product.id,
                    "change_quantity": item.quantity,
                    "previous_stock": prev_stock,
                    "new_stock": product.stock,
                    "type": "stock_refund",
                    "reason": f"Returned {item.quantity} units from refunded Order {order.order_number}",
                    "user_id": user_id
                }
                await self.inventory_repo.create(log_data)
                
        await self.db.commit()
        return await self.order_repo.get_order_with_details(order_id)

    async def get_order(self, order_id: uuid.UUID) -> Optional[Order]:
        return await self.order_repo.get_order_with_details(order_id)

    async def list_orders(
        self,
        query: Optional[str] = None,
        status: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Order]:
        return await self.order_repo.search_orders(
            query_str=query,
            status=status,
            start_date=start_date,
            end_date=end_date,
            skip=skip,
            limit=limit
        )
