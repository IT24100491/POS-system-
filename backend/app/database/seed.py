from sqlalchemy.ext.asyncio import AsyncSession
from app.database.base import Base
from app.database.session import engine
from app.core.security import get_password_hash
from app.core.config import settings
from app.models.user import User
from app.models.settings import Settings
from app.models.category import Category
from app.models.product import Product
from app.models.customer import Customer
from sqlalchemy import select

async def init_db_and_seed():
    # Automatically execute schema creations (useful for local and docker-compose deployment)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        
    # Seed default data
    async with AsyncSession(engine) as session:
        # 1. Seed Admin User
        admin_query = select(User).where(User.email == settings.INITIAL_ADMIN_EMAIL)
        res = await session.execute(admin_query)
        if not res.scalar_one_or_none():
            admin = User(
                name="Admin Manager",
                email=settings.INITIAL_ADMIN_EMAIL,
                hashed_password=get_password_hash(settings.INITIAL_ADMIN_PASSWORD),
                role="admin",
                is_active=True
            )
            session.add(admin)
            
        # 2. Seed Cashier User
        cashier_query = select(User).where(User.email == settings.INITIAL_CASHIER_EMAIL)
        res = await session.execute(cashier_query)
        if not res.scalar_one_or_none():
            cashier = User(
                name="Sarah Cashier",
                email=settings.INITIAL_CASHIER_EMAIL,
                hashed_password=get_password_hash(settings.INITIAL_CASHIER_PASSWORD),
                role="cashier",
                is_active=True
            )
            session.add(cashier)
            
        # 3. Seed Global Settings
        settings_query = select(Settings).limit(1)
        res = await session.execute(settings_query)
        if not res.scalar_one_or_none():
            store_settings = Settings(
                business_name="MetroMart POS Inc.",
                business_address="800 Broadway Ave, New York, NY",
                business_phone="+1 (212) 555-0199",
                tax_rate=8.875,  # NYC Tax Rate
                currency="USD"
            )
            session.add(store_settings)
            
        # 4. Seed Categories and Sample Products
        cat_query = select(Category).limit(1)
        res = await session.execute(cat_query)
        if not res.scalar_one_or_none():
            electronics = Category(name="Electronics", description="Electronics, accessories, and gadgets")
            clothing = Category(name="Apparel", description="Fashion wear and lifestyle accessories")
            food = Category(name="F&B Pantry", description="Fresh snacks, hot beverages, and groceries")
            
            session.add_all([electronics, clothing, food])
            await session.flush()  # Retrieve IDs
            
            p1 = Product(
                name="Sonic Wireless Headphones",
                sku="ELEC-HDP-001",
                barcode="4006381333931",
                description="Over-ear active noise cancelling headphones",
                image_url="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
                price=129.99,
                cost_price=55.00,
                stock=45,
                low_stock_threshold=10,
                category_id=electronics.id,
                is_active=True
            )
            p2 = Product(
                name="Sleek Optical Click Mouse",
                sku="ELEC-MOU-002",
                barcode="4006381333948",
                description="Bluetooth ergonomic mouse",
                image_url="https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=500",
                price=34.50,
                cost_price=15.00,
                stock=4,  # Low stock state
                low_stock_threshold=8,
                category_id=electronics.id,
                is_active=True
            )
            p3 = Product(
                name="Denim Jacket Classic",
                sku="APP-JKT-001",
                barcode="5006381333955",
                description="Classic blue trucker denim jacket",
                image_url="https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=500",
                price=59.00,
                cost_price=22.00,
                stock=30,
                low_stock_threshold=5,
                category_id=clothing.id,
                is_active=True
            )
            p4 = Product(
                name="Organic Espresso Beans",
                sku="FOOD-ESP-001",
                barcode="6006381333962",
                description="1kg dark roast espresso whole beans",
                image_url="https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500",
                price=18.00,
                cost_price=7.50,
                stock=75,
                low_stock_threshold=15,
                category_id=food.id,
                is_active=True
            )
            session.add_all([p1, p2, p3, p4])
            
        # 5. Seed Loyalty Customers
        cust_query = select(Customer).limit(1)
        res = await session.execute(cust_query)
        if not res.scalar_one_or_none():
            c1 = Customer(
                name="Alex Rivera", 
                email="alex.rivera@gmail.com", 
                phone="+1 (555) 012-3456", 
                address="100 Pine Street, NY"
            )
            c2 = Customer(
                name="Jordan Vance", 
                email="jordan.vance@outlook.com", 
                phone="+1 (555) 015-7890", 
                address="222 Oakwood Road, NJ"
            )
            session.add_all([c1, c2])
            
        await session.commit()
