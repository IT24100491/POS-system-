from fastapi import APIRouter, Depends
from typing import Any

from app.schemas.settings import SettingsOut, SettingsUpdate
from app.api.deps import get_settings_service, get_current_user, get_current_active_admin
from app.services.settings import SettingsService
from app.models.user import User

router = APIRouter()

@router.get("/", response_model=SettingsOut)
async def read_settings(
    current_user: User = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service)
) -> Any:
    return await settings_service.get_or_create_settings()

@router.put("/", response_model=SettingsOut)
async def update_settings(
    settings_in: SettingsUpdate,
    current_user: User = Depends(get_current_active_admin),
    settings_service: SettingsService = Depends(get_settings_service)
) -> Any:
    return await settings_service.update_settings(settings_in)
