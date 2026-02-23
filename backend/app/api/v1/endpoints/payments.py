from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session, joinedload
from app.db.session import get_db
from app.models.models import Order, OrderStatus, Payment, User
from app.core.dependencies import get_current_user
from app.core.config import settings

router = APIRouter(tags=["payments"])


@router.post("/payments/intent")
def create_payment_intent(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(Order).filter(Order.id == order_id, Order.collector_id == current_user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == OrderStatus.paid:
        raise HTTPException(status_code=409, detail="Order already paid")

    if settings.STRIPE_SECRET_KEY:
        import stripe
        stripe.api_key = settings.STRIPE_SECRET_KEY
        intent = stripe.PaymentIntent.create(
            amount=int(order.amount * 100),
            currency="usd",
            metadata={"order_id": str(order.id)},
        )
        order.stripe_payment_intent_id = intent.id
        db.commit()
        return {"client_secret": intent.client_secret, "order_id": order.id}
    else:
        # Local dev mock
        mock_intent_id = f"mock_pi_{order.id}"
        order.stripe_payment_intent_id = mock_intent_id
        order.status = OrderStatus.paid
        db.commit()
        return {"client_secret": "mock_secret", "order_id": order.id, "mock": True}


@router.post("/payments/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    body = await request.body()
    sig = request.headers.get("stripe-signature", "")

    if settings.STRIPE_SECRET_KEY and settings.STRIPE_WEBHOOK_SECRET:
        import stripe
        try:
            event = stripe.Webhook.construct_event(body, sig, settings.STRIPE_WEBHOOK_SECRET)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid signature")

        if event["type"] == "payment_intent.succeeded":
            intent_id = event["data"]["object"]["id"]
            order = db.query(Order).filter(Order.stripe_payment_intent_id == intent_id).first()
            if order:
                order.status = OrderStatus.paid
                db.commit()
    return {"received": True}


@router.get("/me/orders")
def my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    orders = (
        db.query(Order)
        .options(joinedload(Order.auction))
        .filter(Order.collector_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [
        {
            "id": o.id,
            "auction_id": o.auction_id,
            "amount": o.amount,
            "status": o.status.value,
            "created_at": o.created_at.isoformat(),
        }
        for o in orders
    ]


@router.get("/artists/me/sales")
def my_sales(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.models import Artwork, Auction
    orders = (
        db.query(Order)
        .join(Auction, Order.auction_id == Auction.id)
        .join(Artwork, Auction.artwork_id == Artwork.id)
        .filter(Artwork.artist_id == current_user.id, Order.status == OrderStatus.paid)
        .all()
    )
    return [
        {
            "id": o.id,
            "auction_id": o.auction_id,
            "amount": o.amount,
            "status": o.status.value,
            "created_at": o.created_at.isoformat(),
        }
        for o in orders
    ]
