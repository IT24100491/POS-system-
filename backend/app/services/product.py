import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.product import ProductRepository
from app.repositories.inventory import InventoryRepository
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate

class ProductService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.product_repo = ProductRepository(db)
        self.inventory_repo = InventoryRepository(db)

    async def create_product(self, product_in: ProductCreate, user_id: uuid.UUID) -> Product:
        existing_sku = await self.product_repo.get_by_sku(product_in.sku)
        if existing_sku:
            raise ValueError(f"SKU {product_in.sku} already exists.")
            
        if product_in.barcode:
            existing_barcode = await self.product_repo.get_by_barcode(product_in.barcode)
            if existing_barcode:
                raise ValueError(f"Barcode {product_in.barcode} already exists.")
                
        # Create product
        product = await self.product_repo.create(product_in)
        
        # Log stock creation in inventory logs
        log_data = {
            "product_id": product.id,
            "change_quantity": product.stock,
            "previous_stock": 0,
            "new_stock": product.stock,
            "type": "new_product",
            "reason": "Initial stock during product creation",
            "user_id": user_id
        }
        await self.inventory_repo.create(log_data)
        return await self.product_repo.get_product_with_category(product.id)

    async def update_product(self, product_id: uuid.UUID, product_in: ProductUpdate, user_id: uuid.UUID) -> Product:
        product = await self.product_repo.get(product_id)
        if not product:
            raise ValueError("Product not found.")
            
        update_data = product_in.model_dump(exclude_unset=True)
        
        if "sku" in update_data and update_data["sku"] != product.sku:
            existing_sku = await self.product_repo.get_by_sku(update_data["sku"])
            if existing_sku:
                raise ValueError(f"SKU {update_data['sku']} already exists.")
                
        if "barcode" in update_data and update_data["barcode"] != product.barcode:
            existing_barcode = await self.product_repo.get_by_barcode(update_data["barcode"])
            if existing_barcode:
                raise ValueError(f"Barcode {update_data['barcode']} already exists.")
                
        stock_changed = False
        prev_stock = product.stock
        new_stock = prev_stock
        
        if "stock" in update_data and update_data["stock"] is not None:
            new_stock = update_data["stock"]
            if new_stock != prev_stock:
                stock_changed = True
                
        updated_product = await self.product_repo.update(product, update_data)
        
        if stock_changed:
            change_quantity = new_stock - prev_stock
            log_data = {
                "product_id": updated_product.id,
                "change_quantity": change_quantity,
                "previous_stock": prev_stock,
                "new_stock": new_stock,
                "type": "stock_adjustment",
                "reason": "Manual stock adjustment on product update",
                "user_id": user_id
            }
            await self.inventory_repo.create(log_data)
            
        return await self.product_repo.get_product_with_category(updated_product.id)

    async def get_product(self, product_id: uuid.UUID) -> Optional[Product]:
        return await self.product_repo.get_product_with_category(product_id)

    async def list_products(
        self,
        query: Optional[str] = None,
        category_id: Optional[uuid.UUID] = None,
        low_stock: Optional[bool] = None,
        is_active: Optional[bool] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Product]:
        return await self.product_repo.search_products(
            query_str=query,
            category_id=category_id,
            low_stock=low_stock,
            is_active=is_active,
            skip=skip,
            limit=limit
        )

    async def delete_product(self, product_id: uuid.UUID) -> Optional[Product]:
        return await self.product_repo.remove(product_id)
