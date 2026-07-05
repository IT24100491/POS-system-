import uuid
from datetime import datetime
from typing import Optional
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict

class SettingsBase(BaseModel):
    business_name: str = Field("Enterprise POS", min_length=2, max_length=100)
    business_address: Optional[str] = None
    business_phone: Optional[str] = Field(None, max_length=20)
    tax_rate: Decimal = Field(Decimal("0.00"), ge=0, le=100)
    currency: str = Field("USD", min_length=1, max_length=10)

class SettingsUpdate(BaseModel):
    business_name: Optional[str] = Field(None, min_length=2, max_length=100)
    business_address: Optional[str] = None
    business_phone: Optional[str] = Field(None, max_length=20)
    tax_rate: Optional[Decimal] = Field(None, ge=0, le=100)
    currency: Optional[str] = Field(None, min_length=1, max_length=10)

class SettingsOut(SettingsBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
