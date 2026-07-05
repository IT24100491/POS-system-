import uuid
from typing import List
from pydantic import BaseModel
from app.schemas.order import OrderOut

class TopProductStats(BaseModel):
    product_id: uuid.UUID
    name: str
    sku: str
    total_quantity: int
    total_revenue: float

class DashboardStatsOut(BaseModel):
    today_revenue: float
    today_orders: int
    monthly_revenue: float
    low_stock_count: int
    recent_sales: List[OrderOut]
    top_products: List[TopProductStats]
