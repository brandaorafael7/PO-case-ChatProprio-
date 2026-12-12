from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.contact import Contact
from app.models.user import User
from app.schemas.chatproprio import ContactRead, ContactUpdateRequest
from app.services.routing.ws_manager import ws_manager

router = APIRouter(prefix="/contacts", tags=["Dados do Cliente"])


@router.patch("/{contact_id}", response_model=ContactRead)
async def update_contact(
    contact_id: UUID,
    payload: ContactUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ContactRead:
    contact = await db.get(Contact, contact_id)
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contato não encontrado.")

    if payload.name is not None:
        contact.name = payload.name.strip()
    if payload.phone is not None:
        contact.phone = payload.phone.strip() or None
    if payload.instagram_handle is not None:
        raw = payload.instagram_handle.strip().lstrip("@")
        contact.instagram_handle = f"@{raw}" if raw else None
    if payload.email is not None:
        contact.email = payload.email.strip() or None
    if payload.tags is not None:
        cleaned_tags = []
        seen = set()
        for t in payload.tags:
            val = t.strip()
            if val and val.lower() not in seen:
                seen.add(val.lower())
                cleaned_tags.append(val[:32])
        contact.tags = cleaned_tags
    if payload.notes is not None:
        contact.notes = payload.notes

    contact.updated_at = datetime.now(timezone.utc)
    db.add(contact)
    await db.commit()
    await db.refresh(contact)

    contact_read = ContactRead.model_validate(contact)
    await ws_manager.broadcast_inbox(
        {
            "event": "CONTACT_UPDATED",
            "contact": contact_read.model_dump(mode="json"),
        }
    )
    return contact_read
