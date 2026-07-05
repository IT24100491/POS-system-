from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Any, Optional
import uuid

from app.schemas.customer import CustomerOut, CustomerCreate, CustomerUpdate
from app.schemas.order import OrderOut
from app.api.deps import get_customer_service, get_current_user, get_current_active_admin
from app.services.customer import CustomerService
from app.models.user import User

router = APIRouter()

@router.get("/", response_model=List[CustomerOut])
async def read_customers(
    query: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    customer_service: CustomerService = Depends(get_customer_service)
) -> Any:
    return await customer_service.list_customers(query=query, skip=skip, limit=limit)

@router.post("/", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
async def create_customer(
    customer_in: CustomerCreate,
    current_user: User = Depends(get_current_user),
    customer_service: CustomerService = Depends(get_customer_service)
) -> Any:
    try:
        return await customer_service.create_customer(customer_in)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/{id}", response_model=CustomerOut)
async def read_customer(
    id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    customer_service: CustomerService = Depends(get_customer_service)
) -> Any:
    customer = await customer_service.get_customer(id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found."
        )
    return customer

@router.put("/{id}", response_model=CustomerOut)
async def update_customer(
    id: uuid.UUID,
    customer_in: CustomerUpdate,
    current_user: User = Depends(get_current_user),
    customer_service: CustomerService = Depends(get_customer_service)
) -> Any:
    try:
        return await customer_service.update_customer(id, customer_in)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.delete("/{id}", response_model=CustomerOut)
async def delete_customer(
    id: uuid.UUID,
    current_user: User = Depends(get_current_active_admin),
    customer_service: CustomerService = Depends(get_customer_service)
) -> Any:
    customer = await customer_service.delete_customer(id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found."
        )
    return customer

@router.get("/{id}/history", response_model=List[OrderOut])
async def read_customer_history(
    id: uuid.UUID,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    customer_service: CustomerService = Depends(get_customer_service)
) -> Any:
    return await customer_service.get_customer_purchase_history(id, skip=skip, limit=limit)
