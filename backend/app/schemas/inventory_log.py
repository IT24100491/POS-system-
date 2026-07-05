import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import UserOut

class ProductMinimalWithStock(BaseModel):
    id: uuid.UUID
    name: str
    sku: str
    stock: int

    model_config = ConfigDict(from_attributes=True)

class InventoryLogBase(BaseModel):
    product_id: uuid.UUID
    change_quantity: int
    type: str = Field(..., pattern="^(order_sale|stock_adjustment|stock_refund|new_product|stock_inflow)$")
    reason: Optional[str] = None

class InventoryLogCreate(InventoryLogBase):
    previous_stock: int
    new_stock: int
    user_id: Optional[uuid.UUID] = None

class InventoryLogOut(InventoryLogBase):
    id: uuid.UUID
    previous_stock: int
    new_stock: int
    user_id: Optional[uuid.UUID] = None
    user: Optional[UserOut] = None
    product: Optional[ProductMinimalWithStock] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class StockAdjustment(BaseModel):
    product_id: uuid.UUID
    quantity: int  # positive to add, negative to subtract
    reason: str = Field(..., min_length=2, max_length=255)
