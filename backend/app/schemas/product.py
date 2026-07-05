import uuid
from datetime import datetime
from typing import Optional
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict, field_validator
from app.schemas.category import CategoryOut

class ProductBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    sku: str = Field(..., min_length=2, max_length=50)
    barcode: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    image_url: Optional[str] = Field(None, max_length=500)
    price: Decimal = Field(..., gt=0)
    cost_price: Decimal = Field(..., ge=0)
    stock: int = Field(0, ge=0)
    low_stock_threshold: int = Field(10, ge=0)
    category_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = True

    @field_validator("barcode", "description", "image_url", mode="before")
    @classmethod
    def empty_str_to_none(cls, v: any) -> any:
        if v == "":
            return None
        return v

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=255)
    sku: Optional[str] = Field(None, min_length=2, max_length=50)
    barcode: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    image_url: Optional[str] = Field(None, max_length=500)
    price: Optional[Decimal] = Field(None, gt=0)
    cost_price: Optional[Decimal] = Field(None, ge=0)
    stock: Optional[int] = Field(None, ge=0)
    low_stock_threshold: Optional[int] = Field(None, ge=0)
    category_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None

    @field_validator("barcode", "description", "image_url", mode="before")
    @classmethod
    def empty_str_to_none(cls, v: any) -> any:
        if v == "":
            return None
        return v

class ProductOut(ProductBase):
    id: uuid.UUID
    category: Optional[CategoryOut] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
