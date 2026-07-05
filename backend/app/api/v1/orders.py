from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Any, Optional
from datetime import datetime
import uuid

from app.schemas.order import OrderOut, OrderCreate
from app.api.deps import get_order_service, get_current_user
from app.services.order import OrderService
from app.models.user import User

router = APIRouter()

@router.get("/", response_model=List[OrderOut])
async def read_orders(
    query: Optional[str] = None,
    status: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    order_service: OrderService = Depends(get_order_service)
) -> Any:
    return await order_service.list_orders(
        query=query,
        status=status,
        start_date=start_date,
        end_date=end_date,
        skip=skip,
        limit=limit
    )

@router.post("/", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
async def create_order(
    order_in: OrderCreate,
    current_user: User = Depends(get_current_user),
    order_service: OrderService = Depends(get_order_service)
) -> Any:
    try:
        return await order_service.create_order(order_in, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/{id}", response_model=OrderOut)
async def read_order(
    id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    order_service: OrderService = Depends(get_order_service)
) -> Any:
    order = await order_service.get_order(id)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found."
        )
    return order

@router.post("/{id}/refund", response_model=OrderOut)
async def refund_order(
    id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    order_service: OrderService = Depends(get_order_service)
) -> Any:
    try:
        return await order_service.refund_order(id, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
