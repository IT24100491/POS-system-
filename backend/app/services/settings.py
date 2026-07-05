from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.settings import SettingsRepository
from app.models.settings import Settings
from app.schemas.settings import SettingsUpdate

class SettingsService:
    def __init__(self, db: AsyncSession):
        self.settings_repo = SettingsRepository(db)

    async def get_or_create_settings(self) -> Settings:
        settings = await self.settings_repo.get_settings()
        if not settings:
            # Create default settings configuration
            default_settings = {
                "business_name": "Enterprise POS",
                "business_address": "123 Main Street, New York, NY",
                "business_phone": "+1 (555) 019-9000",
                "tax_rate": 8.25,
                "currency": "USD"
            }
            settings = await self.settings_repo.create(default_settings)
        return settings

    async def update_settings(self, settings_in: SettingsUpdate) -> Settings:
        settings = await self.get_or_create_settings()
        return await self.settings_repo.update(settings, settings_in)
