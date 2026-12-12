from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user, hash_password, require_admin
from app.db.session import get_db
from app.models.conversation import Conversation
from app.models.enums import ConversationStatus
from app.models.user import User
from app.schemas.chatproprio import UserCreateRequest, UserRead, UserUpdateRequest

router = APIRouter(prefix="/users", tags=["Equipe & Perfis"])


@router.get("")
async def list_users(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    """Lista todos os funcionários da equipe com contagem de atendimentos ativos."""
    res = await db.execute(select(User).order_by(User.is_active.desc(), User.role.asc(), User.name.asc()))
    users = res.scalars().all()

    active_counts_res = await db.execute(
        select(Conversation.assigned_user_id, func.count(Conversation.id))
        .where(Conversation.status == ConversationStatus.IN_PROGRESS)
        .group_by(Conversation.assigned_user_id)
    )
    active_map = {row[0]: int(row[1]) for row in active_counts_res.all() if row[0] is not None}

    closed_counts_res = await db.execute(
        select(Conversation.assigned_user_id, func.count(Conversation.id))
        .where(Conversation.status == ConversationStatus.CLOSED)
        .group_by(Conversation.assigned_user_id)
    )
    closed_map = {row[0]: int(row[1]) for row in closed_counts_res.all() if row[0] is not None}

    return [
        {
            **UserRead.model_validate(u).model_dump(mode="json"),
            "active_conversations": active_map.get(u.id, 0),
            "closed_conversations": closed_map.get(u.id, 0),
        }
        for u in users
    ]


@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserCreateRequest,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> UserRead:
    normalized_email = payload.email.strip().lower()
    existing = await db.execute(select(User).where(User.email == normalized_email))
    if existing.scalars().first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um funcionário cadastrado com este e-mail.",
        )

    user = User(
        name=payload.name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        department=payload.department.strip() or "Vendas Online",
        is_online=False,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return UserRead.model_validate(user)


@router.patch("/{user_id}", response_model=UserRead)
async def update_user(
    user_id: UUID,
    payload: UserUpdateRequest,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> UserRead:
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Funcionário não encontrado.")

    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.role is not None:
        user.role = payload.role
    if payload.department is not None:
        user.department = payload.department.strip()
    if payload.is_active is not None:
        if user.id == admin_user.id and not payload.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Você não pode desativar o seu próprio usuário.",
            )
        user.is_active = payload.is_active
    if payload.is_online is not None:
        user.is_online = payload.is_online
    if payload.password:
        user.password_hash = hash_password(payload.password)

    db.add(user)
    await db.commit()
    await db.refresh(user)
    return UserRead.model_validate(user)
