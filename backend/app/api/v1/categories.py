from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Any
import uuid

from app.schemas.category import CategoryOut, CategoryCreate, CategoryUpdate
from app.api.deps import get_db, get_current_user, get_current_active_admin
from app.repositories.category import CategoryRepository
from app.models.user import User

router = APIRouter()

@router.get("/", response_model=List[CategoryOut])
async def read_categories(
    db = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    repo = CategoryRepository(db)
    return await repo.get_multi()

@router.post("/", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
async def create_category(
    category_in: CategoryCreate,
    current_user: User = Depends(get_current_active_admin),
    db = Depends(get_db)
) -> Any:
    repo = CategoryRepository(db)
    existing = await repo.get_by_name(category_in.name)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Category with this name already exists."
        )
    return await repo.create(category_in)

@router.get("/{id}", response_model=CategoryOut)
async def read_category(
    id: uuid.UUID,
    db = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    repo = CategoryRepository(db)
    category = await repo.get(id)
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found."
        )
    return category

@router.put("/{id}", response_model=CategoryOut)
async def update_category(
    id: uuid.UUID,
    category_in: CategoryUpdate,
    current_user: User = Depends(get_current_active_admin),
    db = Depends(get_db)
) -> Any:
    repo = CategoryRepository(db)
    category = await repo.get(id)
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found."
        )
    if category_in.name and category_in.name != category.name:
        existing = await repo.get_by_name(category_in.name)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category with this name already exists."
            )
    return await repo.update(category, category_in)

@router.delete("/{id}", response_model=CategoryOut)
async def delete_category(
    id: uuid.UUID,
    current_user: User = Depends(get_current_active_admin),
    db = Depends(get_db)
) -> Any:
    repo = CategoryRepository(db)
    category = await repo.get(id)
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found."
        )
    return await repo.remove(id)
