import uuid
from datetime import datetime
from typing import List, Optional
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.customer import CustomerOut
from app.schemas.payment import PaymentOut

class ProductMinimal(BaseModel):
    id: uuid.UUID
    name: str
    sku: str
    price: Decimal

    model_config = ConfigDict(from_attributes=True)

class OrderItemCreate(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(..., gt=0)
    unit_price: Decimal = Field(..., ge=0)
    discount_amount: Decimal = Field(Decimal("0.00"), ge=0)

class OrderItemOut(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    product: Optional[ProductMinimal] = None
    quantity: int
    unit_price: Decimal
    subtotal: Decimal
    discount_amount: Decimal
    total: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class OrderCreate(BaseModel):
    customer_id: Optional[uuid.UUID] = None
    items: List[OrderItemCreate] = Field(..., min_length=1)
    subtotal: Decimal = Field(..., ge=0)
    tax_rate: Decimal = Field(Decimal("0.00"), ge=0)
    tax_amount: Decimal = Field(Decimal("0.00"), ge=0)
    discount_amount: Decimal = Field(Decimal("0.00"), ge=0)
    total: Decimal = Field(..., ge=0)
    
    # Payment detail for instant checkout
    payment_method: str = Field("cash", pattern="^(cash|card|mobile_wallet)$")
    amount_paid: Decimal = Field(..., ge=0)
    change_amount: Decimal = Field(Decimal("0.00"), ge=0)

class OrderOut(BaseModel):
    id: uuid.UUID
    order_number: str
    customer_id: Optional[uuid.UUID] = None
    customer: Optional[CustomerOut] = None
    user_id: uuid.UUID
    subtotal: Decimal
    tax_rate: Decimal
    tax_amount: Decimal
    discount_amount: Decimal
    total: Decimal
    status: str
    items: List[OrderItemOut]
    payments: List[PaymentOut]
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
