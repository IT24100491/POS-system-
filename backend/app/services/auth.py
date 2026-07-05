import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.user import UserRepository
from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate
from app.core.security import verify_password, get_password_hash

class AuthService:
    def __init__(self, db: AsyncSession):
        self.user_repo = UserRepository(db)

    async def authenticate_user(self, email: str, password: str) -> Optional[User]:
        user = await self.user_repo.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        if not user.is_active:
            return None
        return user

    async def register_user(self, user_in: UserCreate) -> User:
        existing = await self.user_repo.get_by_email(user_in.email)
        if existing:
            raise ValueError("User with this email already exists.")
            
        hashed_password = get_password_hash(user_in.password)
        
        # Create user dictionary for repo.create
        user_data = {
            "name": user_in.name,
            "email": user_in.email,
            "role": user_in.role,
            "hashed_password": hashed_password,
            "is_active": user_in.is_active
        }
        return await self.user_repo.create(user_data)

    async def update_user_profile(self, user_id: uuid.UUID, user_in: UserUpdate) -> User:
        user = await self.user_repo.get(user_id)
        if not user:
            raise ValueError("User not found.")
            
        update_data = user_in.model_dump(exclude_unset=True)
        if "password" in update_data and update_data["password"]:
            update_data["hashed_password"] = get_password_hash(update_data["password"])
            del update_data["password"]
            
        if "email" in update_data and update_data["email"] != user.email:
            existing = await self.user_repo.get_by_email(update_data["email"])
            if existing:
                raise ValueError("Email is already taken.")
                
        return await self.user_repo.update(user, update_data)
        
    async def change_password(self, user_id: uuid.UUID, current_password: str, new_password: str) -> User:
        user = await self.user_repo.get(user_id)
        if not user:
            raise ValueError("User not found.")
        if not verify_password(current_password, user.hashed_password):
            raise ValueError("Invalid current password.")
            
        hashed_password = get_password_hash(new_password)
        return await self.user_repo.update(user, {"hashed_password": hashed_password})
