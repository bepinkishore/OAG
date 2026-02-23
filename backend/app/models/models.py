from datetime import datetime
from enum import Enum as PyEnum
from typing import Optional
from sqlalchemy import (
    Column, String, Integer, Float, DateTime, Boolean, Text,
    ForeignKey, Enum, JSON, func
)
from sqlalchemy.orm import relationship
from app.db.session import Base


class UserRole(str, PyEnum):
    visitor = "visitor"
    collector = "collector"
    artist = "artist"
    admin = "admin"


class ArtworkStatus(str, PyEnum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    active = "active"
    sold = "sold"
    unsold = "unsold"


class OrderStatus(str, PyEnum):
    pending = "pending"
    paid = "paid"
    failed = "failed"


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)  # Cognito sub or local UUID
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=True)  # null if using Cognito
    full_name = Column(String, nullable=False)
    role = Column(Enum(UserRole), default=UserRole.visitor, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    artworks = relationship("Artwork", back_populates="artist", foreign_keys="Artwork.artist_id")
    bids = relationship("Bid", back_populates="bidder")
    orders = relationship("Order", back_populates="collector")
    audit_logs = relationship("AuditLog", back_populates="actor")


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False)
    slug = Column(String, unique=True, nullable=False, index=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    artworks = relationship("Artwork", back_populates="category")


class Artwork(Base):
    __tablename__ = "artworks"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String, nullable=False)
    description = Column(Text)
    medium = Column(String)
    year = Column(Integer)
    dimensions = Column(String)
    starting_price = Column(Float, nullable=False)
    reserve_price = Column(Float)
    auction_window_hours = Column(Integer, default=48)
    image_keys = Column(JSON, default=list)  # S3 keys or local paths
    status = Column(Enum(ArtworkStatus), default=ArtworkStatus.pending, nullable=False)
    rejection_reason = Column(Text)
    deleted_at = Column(DateTime, nullable=True)

    artist_id = Column(String, ForeignKey("users.id"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    artist = relationship("User", back_populates="artworks", foreign_keys=[artist_id])
    category = relationship("Category", back_populates="artworks")
    auction = relationship("Auction", back_populates="artwork", uselist=False)


class Auction(Base):
    __tablename__ = "auctions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    artwork_id = Column(Integer, ForeignKey("artworks.id"), unique=True, nullable=False)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    is_closed = Column(Boolean, default=False)
    current_price = Column(Float)

    artwork = relationship("Artwork", back_populates="auction")
    bids = relationship("Bid", back_populates="auction", order_by="Bid.amount.desc()")
    order = relationship("Order", back_populates="auction", uselist=False)


class Bid(Base):
    __tablename__ = "bids"

    id = Column(Integer, primary_key=True, autoincrement=True)
    auction_id = Column(Integer, ForeignKey("auctions.id"), nullable=False)
    bidder_id = Column(String, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    placed_at = Column(DateTime, default=datetime.utcnow)

    auction = relationship("Auction", back_populates="bids")
    bidder = relationship("User", back_populates="bids")
    order = relationship("Order", back_populates="winning_bid", uselist=False)


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, autoincrement=True)
    auction_id = Column(Integer, ForeignKey("auctions.id"), nullable=False)
    winning_bid_id = Column(Integer, ForeignKey("bids.id"), nullable=False)
    collector_id = Column(String, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(Enum(OrderStatus), default=OrderStatus.pending)
    stripe_payment_intent_id = Column(String, nullable=True)
    invoice_key = Column(String, nullable=True)  # S3 key
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    auction = relationship("Auction", back_populates="order")
    winning_bid = relationship("Bid", back_populates="order")
    collector = relationship("User", back_populates="orders")
    payment = relationship("Payment", back_populates="order", uselist=False)


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    stripe_payment_intent_id = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    order = relationship("Order", back_populates="payment")


class Policy(Base):
    __tablename__ = "policies"

    id = Column(Integer, primary_key=True, autoincrement=True)
    key = Column(String, unique=True, nullable=False)
    value = Column(String, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    actor_id = Column(String, ForeignKey("users.id"), nullable=False)
    action = Column(String, nullable=False)
    entity = Column(String, nullable=False)
    entity_id = Column(String, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    metadata_ = Column("metadata", JSON, default=dict)

    actor = relationship("User", back_populates="audit_logs")
