import io
import csv
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from sqlalchemy import func, select, desc, and_
from sqlalchemy.ext.asyncio import AsyncSession
from openpyxl import Workbook

from app.models.order import Order, OrderItem
from app.models.product import Product
from app.repositories.order import OrderRepository

class ReportService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.order_repo = OrderRepository(db)

    async def get_dashboard_stats(self) -> Dict[str, Any]:
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # Today's Revenue, Subtotal, Discount & Orders Count
        today_query = select(
            func.coalesce(func.sum(Order.total), 0).label("total"),
            func.coalesce(func.sum(Order.subtotal), 0).label("subtotal"),
            func.coalesce(func.sum(Order.discount_amount), 0).label("discount"),
            func.count(Order.id).label("count")
        ).where(
            and_(
                Order.created_at >= today_start,
                Order.status == "completed"
            )
        )
        today_res = await self.db.execute(today_query)
        today_row = today_res.fetchone()
        today_revenue = float(today_row[0]) if today_row else 0.0
        today_subtotal = float(today_row[1]) if today_row else 0.0
        today_discount = float(today_row[2]) if today_row else 0.0
        today_count = int(today_row[3]) if today_row else 0
        
        # Today's Cost of Goods Sold
        today_cost_query = (
            select(
                func.coalesce(func.sum(OrderItem.quantity * Product.cost_price), 0)
            )
            .select_from(Order)
            .join(OrderItem, Order.id == OrderItem.order_id)
            .join(Product, OrderItem.product_id == Product.id)
            .where(
                and_(
                    Order.created_at >= today_start,
                    Order.status == "completed"
                )
            )
        )
        today_cost_res = await self.db.execute(today_cost_query)
        today_cost = float(today_cost_res.scalar_one_or_none() or 0.0)
        today_profit = today_subtotal - today_discount - today_cost

        # Monthly Revenue, Subtotal & Discount
        month_query = select(
            func.coalesce(func.sum(Order.total), 0).label("total"),
            func.coalesce(func.sum(Order.subtotal), 0).label("subtotal"),
            func.coalesce(func.sum(Order.discount_amount), 0).label("discount")
        ).where(
            and_(
                Order.created_at >= month_start,
                Order.status == "completed"
            )
        )
        month_res = await self.db.execute(month_query)
        month_row = month_res.fetchone()
        month_revenue = float(month_row[0]) if month_row else 0.0
        month_subtotal = float(month_row[1]) if month_row else 0.0
        month_discount = float(month_row[2]) if month_row else 0.0

        # Monthly Cost of Goods Sold
        month_cost_query = (
            select(
                func.coalesce(func.sum(OrderItem.quantity * Product.cost_price), 0)
            )
            .select_from(Order)
            .join(OrderItem, Order.id == OrderItem.order_id)
            .join(Product, OrderItem.product_id == Product.id)
            .where(
                and_(
                    Order.created_at >= month_start,
                    Order.status == "completed"
                )
            )
        )
        month_cost_res = await self.db.execute(month_cost_query)
        month_cost = float(month_cost_res.scalar_one_or_none() or 0.0)
        month_profit = month_subtotal - month_discount - month_cost
        
        # Low Stock Count
        low_stock_query = select(func.count(Product.id)).where(
            and_(
                Product.stock <= Product.low_stock_threshold,
                Product.is_active == True
            )
        )
        low_stock_res = await self.db.execute(low_stock_query)
        low_stock_count = int(low_stock_res.scalar_one_or_none() or 0)
        
        # Recent Sales (last 5 orders)
        recent_sales = await self.order_repo.search_orders(limit=5)
        
        # Top Selling Products
        top_products = await self.get_top_selling_products(limit=5)
        
        return {
            "today_revenue": today_revenue,
            "today_orders": today_count,
            "today_profit": today_profit,
            "monthly_revenue": month_revenue,
            "monthly_profit": month_profit,
            "low_stock_count": low_stock_count,
            "recent_sales": recent_sales,
            "top_products": top_products
        }

    async def get_top_selling_products(self, limit: int = 5) -> List[Dict[str, Any]]:
        query = (
            select(
                Product.id,
                Product.name,
                Product.sku,
                func.sum(OrderItem.quantity).label("total_quantity"),
                func.sum(OrderItem.total).label("total_revenue")
            )
            .join(OrderItem, Product.id == OrderItem.product_id)
            .join(Order, OrderItem.order_id == Order.id)
            .where(Order.status == "completed")
            .group_by(Product.id, Product.name, Product.sku)
            .order_by(desc("total_quantity"))
            .limit(limit)
        )
        res = await self.db.execute(query)
        rows = res.all()
        return [
            {
                "product_id": row[0],
                "name": row[1],
                "sku": row[2],
                "total_quantity": int(row[3]),
                "total_revenue": float(row[4])
            }
            for row in rows
        ]

    async def get_sales_history_chart(self, range_type: str = "daily") -> List[Dict[str, Any]]:
        now = datetime.utcnow()
        filters = [Order.status == "completed"]
        
        is_sqlite = self.db.bind.dialect.name == "sqlite"
        if range_type == "daily":
            start_date = now - timedelta(days=6)
            date_col = func.strftime("%Y-%m-%d", Order.created_at) if is_sqlite else func.to_char(Order.created_at, "YYYY-MM-DD")
            filters.append(Order.created_at >= start_date)
        elif range_type == "weekly":
            start_date = now - timedelta(weeks=4)
            date_col = func.strftime("%Y-%W", Order.created_at) if is_sqlite else func.to_char(Order.created_at, "YYYY-WW")
            filters.append(Order.created_at >= start_date)
        else:  # monthly
            start_date = now - timedelta(days=180)
            date_col = func.strftime("%Y-%m", Order.created_at) if is_sqlite else func.to_char(Order.created_at, "YYYY-MM")
            filters.append(Order.created_at >= start_date)
            
        query = (
            select(
                date_col.label("period"),
                func.coalesce(func.sum(Order.total), 0).label("revenue"),
                func.count(Order.id).label("orders_count")
            )
            .where(and_(*filters))
            .group_by("period")
            .order_by("period")
        )
        res = await self.db.execute(query)
        rows = res.all()
        return [
            {
                "period": row[0],
                "revenue": float(row[1]),
                "orders_count": int(row[2])
            }
            for row in rows
        ]

    async def get_sales_history_list(
        self,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> List[Order]:
        return await self.order_repo.search_orders(
            start_date=start_date,
            end_date=end_date,
            limit=5000
        )

    async def export_sales_csv(self, orders: List[Order]) -> str:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Order Number", "Date", "Customer Name", "Subtotal", "Tax Amount", "Discount Amount", "Total", "Status"])
        
        for order in orders:
            cust_name = order.customer.name if order.customer else "Walk-in Customer"
            date_str = order.created_at.strftime("%Y-%m-%d %H:%M:%S")
            writer.writerow([
                order.order_number,
                date_str,
                cust_name,
                order.subtotal,
                order.tax_amount,
                order.discount_amount,
                order.total,
                order.status
            ])
        return output.getvalue()

    async def export_sales_excel(self, orders: List[Order]) -> bytes:
        wb = Workbook()
        ws = wb.active
        ws.title = "Sales Report"
        ws.append(["Order Number", "Date", "Customer Name", "Subtotal", "Tax Amount", "Discount Amount", "Total", "Status"])
        
        for order in orders:
            cust_name = order.customer.name if order.customer else "Walk-in Customer"
            date_str = order.created_at.strftime("%Y-%m-%d %H:%M:%S")
            ws.append([
                order.order_number,
                date_str,
                cust_name,
                float(order.subtotal),
                float(order.tax_amount),
                float(order.discount_amount),
                float(order.total),
                order.status
            ])
            
        file_stream = io.BytesIO()
        wb.save(file_stream)
        file_stream.seek(0)
        return file_stream.getvalue()
