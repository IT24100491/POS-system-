# Import all models to ensure their metadata is registered with the Base
from app.models.base_model import Base
from app.models.user import User
from app.models.category import Category
from app.models.product import Product
from app.models.customer import Customer
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.inventory_log import InventoryLog
from app.models.settings import Settings
