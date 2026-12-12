from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import create_access_token, get_current_user, verify_password
from app.db.session import get_db
from app.models.user import User
from app.schemas.chatproprio import (
    LoginRequest,
    LoginResponse,
    ToggleOnlineRequest,
    UserRead,
)
from app.services.routing.ws_manager import ws_manager

router = APIRouter(prefix="/auth", tags=["Autenticação"])


@router.get("/demo-accounts")
async def list_demo_accounts(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    """Lista perfis ativos para acesso rápido em modo de demonstração (sem expor senhas)."""
    if settings.ENVIRONMENT != "development":
        return []
    res = await db.execute(
        select(User).where(User.is_active.is_(True)).order_by(User.role.asc(), User.name.asc())
    )
    users = res.scalars().all()
    return [
        {
            "id": str(u.id),
            "name": u.name,
            "email": u.email,
            "role": u.role.value,
            "department": u.department,
            "is_online": u.is_online,
        }
        for u in users
    ]


@router.post("/login", response_model=LoginResponse)
async def login(
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db),
) -> LoginResponse:
    res = await db.execute(select(User).where(User.email == payload.email.strip().lower()))
    user = res.scalars().first()
    if not user or not user.is_active or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha inválidos.",
        )

    token = create_access_token(user)
    return LoginResponse(
        access_token=token,
        user=UserRead.model_validate(user),
    )


@router.get("/me", response_model=UserRead)
async def get_me(current_user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.model_validate(current_user)


@router.patch("/me/online", response_model=UserRead)
async def toggle_my_online_status(
    payload: ToggleOnlineRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserRead:
    current_user.is_online = payload.is_online
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)

    await ws_manager.broadcast_inbox(
        {
            "event": "AGENT_PRESENCE_UPDATED",
            "user_id": str(current_user.id),
            "is_online": current_user.is_online,
        }
    )
    return UserRead.model_validate(current_user)
