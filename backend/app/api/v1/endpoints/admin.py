from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from app.db.session import get_db
from app.models.models import Artwork, ArtworkStatus, AuditLog, Policy, User, Auction, Order, OrderStatus
from app.schemas.schemas import ArtworkOut, PolicyOut, PolicyUpdate, PaginatedResponse
from app.core.dependencies import require_admin

router = APIRouter(prefix="/admin", tags=["admin"])


# ── Artwork approval queue ─────────────────────────────────────────────────

@router.get("/artworks", response_model=PaginatedResponse)
def admin_list_artworks(
    status: Optional[str] = "pending",
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    q = db.query(Artwork).options(joinedload(Artwork.artist), joinedload(Artwork.category))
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


@router.post("/artworks/{artwork_id}/approve", response_model=ArtworkOut)
def approve_artwork(
    artwork_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    art = db.query(Artwork).filter(Artwork.id == artwork_id).first()
    if not art:
        raise HTTPException(status_code=404, detail="Artwork not found")
    art.status = ArtworkStatus.approved
    art.updated_at = datetime.utcnow()

    # Create auction entry
    from datetime import timedelta
    now = datetime.utcnow()
    auction = Auction(
        artwork_id=art.id,
        start_time=now,
        end_time=now + timedelta(hours=art.auction_window_hours),
        current_price=art.starting_price,
    )
    db.add(auction)

    log = AuditLog(actor_id=admin.id, action="approve", entity="artwork", entity_id=str(artwork_id))
    db.add(log)
    db.commit()
    db.refresh(art)
    return art


@router.post("/artworks/{artwork_id}/reject")
def reject_artwork(
    artwork_id: int,
    reason: str = "",
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    art = db.query(Artwork).filter(Artwork.id == artwork_id).first()
    if not art:
        raise HTTPException(status_code=404, detail="Artwork not found")
    art.status = ArtworkStatus.rejected
    art.rejection_reason = reason
    art.updated_at = datetime.utcnow()
    log = AuditLog(
        actor_id=admin.id, action="reject", entity="artwork",
        entity_id=str(artwork_id), metadata_={"reason": reason}
    )
    db.add(log)
    db.commit()
    return {"message": "Artwork rejected", "reason": reason}


# ── Auction close ──────────────────────────────────────────────────────────

@router.post("/auctions/{auction_id}/close")
def close_auction(
    auction_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    auction = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    if auction.is_closed:
        raise HTTPException(status_code=409, detail="Already closed")

    bids = sorted(auction.bids, key=lambda b: b.amount, reverse=True)
    winning_bid = None
    for bid in bids:
        reserve = auction.artwork.reserve_price
        if reserve is None or bid.amount >= reserve:
            winning_bid = bid
            break

    auction.is_closed = True
    if winning_bid:
        auction.artwork.status = ArtworkStatus.sold
        order = Order(
            auction_id=auction_id,
            winning_bid_id=winning_bid.id,
            collector_id=winning_bid.bidder_id,
            amount=winning_bid.amount,
            status=OrderStatus.pending,
        )
        db.add(order)
    else:
        auction.artwork.status = ArtworkStatus.unsold

    db.commit()
    return {"message": "Auction closed", "winner": winning_bid.bidder_id if winning_bid else None}


# ── Policies ───────────────────────────────────────────────────────────────

@router.get("/policies", response_model=list[PolicyOut])
def get_policies(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(Policy).all()


@router.put("/policies/{key}", response_model=PolicyOut)
def update_policy(
    key: str,
    payload: PolicyUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    policy = db.query(Policy).filter(Policy.key == key).first()
    if not policy:
        policy = Policy(key=key, value=payload.value)
        db.add(policy)
    else:
        policy.value = payload.value
        policy.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(policy)
    return policy


# ── Audit log ──────────────────────────────────────────────────────────────

@router.get("/audit-logs")
def get_audit_logs(
    page: int = 1,
    page_size: int = 50,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    q = db.query(AuditLog).options(joinedload(AuditLog.actor)).order_by(AuditLog.timestamp.desc())
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [
            {
                "id": l.id,
                "actor": l.actor.full_name if l.actor else "?",
                "action": l.action,
                "entity": l.entity,
                "entity_id": l.entity_id,
                "timestamp": l.timestamp.isoformat(),
                "metadata": l.metadata_,
            }
            for l in items
        ],
        "total": total,
    }
