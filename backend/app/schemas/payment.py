import uuid
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict

class PaymentBase(BaseModel):
    payment_method: str = Field("cash", pattern="^(cash|card|mobile_wallet)$")
    amount_paid: Decimal = Field(..., gt=0)
    change_amount: Decimal = Field(Decimal("0.00"), ge=0)

class PaymentCreate(PaymentBase):
    pass

class PaymentOut(PaymentBase):
    id: uuid.UUID
    order_id: uuid.UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
