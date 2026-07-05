from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Any
import uuid

from app.schemas.inventory_log import InventoryLogOut, StockAdjustment
from app.api.deps import get_inventory_service, get_current_user
from app.services.inventory import InventoryService
from app.models.user import User

router = APIRouter()

@router.post("/adjust", response_model=InventoryLogOut)
async def adjust_stock(
    adjustment: StockAdjustment,
    current_user: User = Depends(get_current_user),
    inventory_service: InventoryService = Depends(get_inventory_service)
) -> Any:
    try:
        return await inventory_service.adjust_stock(adjustment, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/logs", response_model=List[InventoryLogOut])
async def read_inventory_logs(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    inventory_service: InventoryService = Depends(get_inventory_service)
) -> Any:
    return await inventory_service.get_all_logs(skip=skip, limit=limit)

@router.get("/logs/product/{product_id}", response_model=List[InventoryLogOut])
async def read_product_logs(
    product_id: uuid.UUID,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    inventory_service: InventoryService = Depends(get_inventory_service)
) -> Any:
    return await inventory_service.get_product_logs(product_id, skip=skip, limit=limit)
