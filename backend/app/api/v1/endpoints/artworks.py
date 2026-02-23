import os
import shutil
import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload
from app.db.session import get_db
from app.models.models import Artwork, ArtworkStatus, User, UserRole, AuditLog
from app.schemas.schemas import ArtworkCreate, ArtworkUpdate, ArtworkOut, PaginatedResponse
from app.core.dependencies import get_current_user, require_admin, require_artist
from app.core.config import settings

router = APIRouter(tags=["artworks"])

ALLOWED_STATUSES_FOR_EDIT = {ArtworkStatus.pending, ArtworkStatus.rejected}
ALLOWED_STATUSES_FOR_DELETE = {ArtworkStatus.pending, ArtworkStatus.rejected, ArtworkStatus.unsold}


def get_artwork_or_404(artwork_id: int, db: Session) -> Artwork:
    art = db.query(Artwork).filter(Artwork.id == artwork_id, Artwork.deleted_at.is_(None)).first()
    if not art:
        raise HTTPException(status_code=404, detail="Artwork not found")
    return art


# ── Public catalog ────────────────────────────────────────────────────────────

@router.get("/artworks", response_model=PaginatedResponse)
def browse_artworks(
    categoryId: Optional[int] = None,
    artistId: Optional[str] = None,
    sort: str = "created_at",
    priceMin: Optional[float] = None,
    priceMax: Optional[float] = None,
    endingSoon: bool = False,
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
):
    q = (
        db.query(Artwork)
        .options(joinedload(Artwork.artist), joinedload(Artwork.category), joinedload(Artwork.auction))
        .filter(Artwork.status == ArtworkStatus.approved, Artwork.deleted_at.is_(None))
    )
    if categoryId:
        q = q.filter(Artwork.category_id == categoryId)
    if artistId:
        q = q.filter(Artwork.artist_id == artistId)
    if priceMin is not None:
        q = q.filter(Artwork.starting_price >= priceMin)
    if priceMax is not None:
        q = q.filter(Artwork.starting_price <= priceMax)

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedResponse(
        items=[ArtworkOut.model_validate(a) for a in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/artworks/{artwork_id}", response_model=ArtworkOut)
def get_artwork(artwork_id: int, db: Session = Depends(get_db)):
    art = (
        db.query(Artwork)
        .options(joinedload(Artwork.artist), joinedload(Artwork.category))
        .filter(Artwork.id == artwork_id, Artwork.deleted_at.is_(None))
        .first()
    )
    if not art:
        raise HTTPException(status_code=404, detail="Artwork not found")
    return art


# ── Artist routes ─────────────────────────────────────────────────────────────

@router.post("/artists/me/artworks", response_model=ArtworkOut, status_code=201)
def create_artwork(
    payload: ArtworkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artist),
):
    art = Artwork(
        artist_id=current_user.id,
        title=payload.title,
        description=payload.description,
        medium=payload.medium,
        year=payload.year,
        dimensions=payload.dimensions,
        category_id=payload.category_id,
        starting_price=payload.starting_price,
        reserve_price=payload.reserve_price,
        auction_window_hours=payload.auction_window_hours,
        image_keys=payload.image_keys,
        status=ArtworkStatus.pending,
    )
    db.add(art)
    db.commit()
    db.refresh(art)
    return art


@router.get("/artists/me/artworks", response_model=PaginatedResponse)
def my_artworks(
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artist),
):
    q = db.query(Artwork).filter(Artwork.artist_id == current_user.id, Artwork.deleted_at.is_(None))
    if status and status != "*":
        q = q.filter(Artwork.status == status)
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedResponse(
        items=[ArtworkOut.model_validate(a) for a in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.patch("/artists/me/artworks/{artwork_id}", response_model=ArtworkOut)
def update_my_artwork(
    artwork_id: int,
    payload: ArtworkUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artist),
):
    art = get_artwork_or_404(artwork_id, db)
    if art.artist_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Not your artwork")
    if art.status not in ALLOWED_STATUSES_FOR_EDIT:
        raise HTTPException(status_code=409, detail="Cannot edit artwork in current status")
    for field, val in payload.model_dump(exclude_none=True).items():
        setattr(art, field, val)
    art.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(art)
    return art


@router.delete("/artists/me/artworks/{artwork_id}", status_code=204)
def delete_my_artwork(
    artwork_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artist),
):
    art = get_artwork_or_404(artwork_id, db)
    if art.artist_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Not your artwork")
    if art.status not in ALLOWED_STATUSES_FOR_DELETE:
        raise HTTPException(status_code=409, detail="Cannot delete sold artwork")
    art.deleted_at = datetime.utcnow()
    db.commit()


# ── Image upload ──────────────────────────────────────────────────────────────

@router.post("/artworks/upload-image")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(require_artist),
):
    if file.content_type not in ("image/jpeg", "image/png"):
        raise HTTPException(status_code=422, detail="Only JPG/PNG allowed")
    content = await file.read()
    if len(content) > settings.MAX_IMAGE_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=422, detail=f"Image must be ≤{settings.MAX_IMAGE_SIZE_MB}MB")

    upload_dir = settings.UPLOAD_DIR
    os.makedirs(upload_dir, exist_ok=True)
    filename = f"{uuid.uuid4()}{os.path.splitext(file.filename or '.jpg')[1]}"
    path = os.path.join(upload_dir, filename)
    with open(path, "wb") as f:
        f.write(content)
    return {"key": filename, "url": f"/uploads/{filename}"}
