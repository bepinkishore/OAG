from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from app.db.session import get_db
from app.models.models import Bid, Auction, Policy, User
from app.schemas.schemas import BidCreate, BidOut
from app.core.dependencies import get_current_user
from app.core.config import settings

router = APIRouter(tags=["bids"])


def get_daily_bid_cap(db: Session) -> int:
    policy = db.query(Policy).filter(Policy.key == "daily_bid_cap").first()
    if policy:
        try:
            return int(policy.value)
        except ValueError:
            pass
    return settings.DAILY_BID_CAP


@router.post("/bids", response_model=BidOut, status_code=201)
def place_bid(
    payload: BidCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    auction = db.query(Auction).filter(Auction.id == payload.auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    if auction.is_closed:
        raise HTTPException(status_code=409, detail="Auction is closed")
    now = datetime.utcnow()
    if now < auction.start_time or now > auction.end_time:
        raise HTTPException(status_code=409, detail="Auction not active")

    # Min increment check
    current = auction.current_price or auction.artwork.starting_price
    if payload.amount <= current:
        raise HTTPException(
            status_code=400,
            detail=f"Bid must be greater than current price {current}"
        )

    # Daily cap check
    cap = get_daily_bid_cap(db)
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_count = (
        db.query(func.count(Bid.id))
        .filter(Bid.bidder_id == current_user.id, Bid.placed_at >= today_start)
        .scalar()
    )
    if today_count >= cap:
        raise HTTPException(status_code=429, detail=f"Daily bid limit of {cap} reached")

    bid = Bid(
        auction_id=payload.auction_id,
        bidder_id=current_user.id,
        amount=payload.amount,
    )
    db.add(bid)
    auction.current_price = payload.amount
    db.commit()
    db.refresh(bid)
    return bid


@router.get("/me/bids", response_model=list[BidOut])
def my_bids(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bids = (
        db.query(Bid)
        .options(joinedload(Bid.auction))
        .filter(Bid.bidder_id == current_user.id)
        .order_by(Bid.placed_at.desc())
        .all()
    )
    return bids


@router.get("/auctions/{auction_id}", response_model=dict)
def get_auction(auction_id: int, db: Session = Depends(get_db)):
    auction = (
        db.query(Auction)
        .options(
            joinedload(Auction.artwork),
            joinedload(Auction.bids).joinedload(Bid.bidder),
        )
        .filter(Auction.id == auction_id)
        .first()
    )
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    return {
        "id": auction.id,
        "artwork_id": auction.artwork_id,
        "start_time": auction.start_time.isoformat(),
        "end_time": auction.end_time.isoformat(),
        "is_closed": auction.is_closed,
        "current_price": auction.current_price,
        "artwork": {
            "id": auction.artwork.id,
            "title": auction.artwork.title,
            "image_keys": auction.artwork.image_keys,
            "starting_price": auction.artwork.starting_price,
        },
        "bids": [
            {
                "id": b.id,
                "amount": b.amount,
                "bidder_name": b.bidder.full_name if b.bidder else "?",
                "placed_at": b.placed_at.isoformat(),
            }
            for b in sorted(auction.bids, key=lambda x: x.amount, reverse=True)
        ],
    }


@router.get("/auctions")
def list_auctions(db: Session = Depends(get_db)):
    from app.models.models import Artwork
    auctions = (
        db.query(Auction)
        .options(joinedload(Auction.artwork).joinedload(Artwork.category))
        .filter(Auction.is_closed == False)
        .all()
    )
    result = []
    for a in auctions:
        result.append({
            "id": a.id,
            "artwork_id": a.artwork_id,
            "start_time": a.start_time.isoformat(),
            "end_time": a.end_time.isoformat(),
            "is_closed": a.is_closed,
            "current_price": a.current_price,
            "artwork": {
                "id": a.artwork.id,
                "title": a.artwork.title,
                "image_keys": a.artwork.image_keys,
                "starting_price": a.artwork.starting_price,
                "artist_id": a.artwork.artist_id,
                "category": {"name": a.artwork.category.name} if a.artwork.category else None,
            },
        })
    return result
