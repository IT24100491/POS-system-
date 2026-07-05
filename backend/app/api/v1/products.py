from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from typing import List, Any, Optional
import uuid
import shutil
import os

from app.schemas.product import ProductOut, ProductCreate, ProductUpdate
from app.api.deps import get_product_service, get_current_user, get_current_active_admin
from app.services.product import ProductService
from app.models.user import User

router = APIRouter()

@router.get("/", response_model=List[ProductOut])
async def read_products(
    query: Optional[str] = None,
    category_id: Optional[str] = None,
    low_stock: Optional[bool] = None,
    is_active: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    product_service: ProductService = Depends(get_product_service)
) -> Any:
    parsed_category_id = None
    if category_id and category_id.strip():
        try:
            parsed_category_id = uuid.UUID(category_id)
        except ValueError:
            pass
    return await product_service.list_products(
        query=query,
        category_id=parsed_category_id,
        low_stock=low_stock,
        is_active=is_active,
        skip=skip,
        limit=limit
    )

@router.post("/", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
async def create_product(
    product_in: ProductCreate,
    current_user: User = Depends(get_current_active_admin),
    product_service: ProductService = Depends(get_product_service)
) -> Any:
    try:
        return await product_service.create_product(product_in, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/{id}", response_model=ProductOut)
async def read_product(
    id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    product_service: ProductService = Depends(get_product_service)
) -> Any:
    product = await product_service.get_product(id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found."
        )
    return product

@router.put("/{id}", response_model=ProductOut)
async def update_product(
    id: uuid.UUID,
    product_in: ProductUpdate,
    current_user: User = Depends(get_current_active_admin),
    product_service: ProductService = Depends(get_product_service)
) -> Any:
    try:
        return await product_service.update_product(id, product_in, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.delete("/{id}", response_model=ProductOut)
async def delete_product(
    id: uuid.UUID,
    current_user: User = Depends(get_current_active_admin),
    product_service: ProductService = Depends(get_product_service)
) -> Any:
    product = await product_service.delete_product(id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found or delete restricted."
        )
    return product

@router.post("/upload-image")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_admin)
) -> Any:
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a valid image."
        )
    
    file_ext = os.path.splitext(file.filename)[1]
    if not file_ext:
        file_ext = "." + file.content_type.split("/")[1]
        
    filename = f"{uuid.uuid4()}{file_ext}"
    
    current_dir = os.path.dirname(__file__)
    app_dir = os.path.abspath(os.path.join(current_dir, "..", ".."))
    uploads_dir = os.path.join(app_dir, "static", "uploads")
    os.makedirs(uploads_dir, exist_ok=True)
    
    file_path = os.path.join(uploads_dir, filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save file: {str(e)}"
        )
        
    return {"url": f"http://localhost:8000/uploads/{filename}"}
