from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.entities import SavedMaterial, User
from app.schemas.features import SavedCreateRequest, SavedRead

router = APIRouter(prefix="/saved", tags=["Saved Materials"])


@router.get("", response_model=List[SavedRead])
def list_saved_materials(
    item_type: Optional[str] = Query(default=None),
    subject_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[SavedMaterial]:
    q = db.query(SavedMaterial).filter(SavedMaterial.user_id == current_user.id)
    if item_type:
        q = q.filter(SavedMaterial.item_type == item_type)
    if subject_id:
        q = q.filter(SavedMaterial.subject_id == subject_id)
    if search:
        q = q.filter(SavedMaterial.title.ilike(f"%{search.strip()}%"))
    return q.order_by(SavedMaterial.created_at.desc()).all()


@router.post("", response_model=SavedRead, status_code=status.HTTP_201_CREATED)
def save_material(
    payload: SavedCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SavedMaterial:
    item = SavedMaterial(
        user_id=current_user.id,
        subject_id=payload.subject_id or None,
        item_type=payload.item_type,
        item_id=payload.item_id,
        title=payload.title.strip(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{saved_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_material(
    saved_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    item = (
        db.query(SavedMaterial)
        .filter(SavedMaterial.id == saved_id, SavedMaterial.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved material not found.")
    db.delete(item)
    db.commit()
