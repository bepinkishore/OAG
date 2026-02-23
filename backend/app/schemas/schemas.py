from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, field_validator, model_validator
from app.models.models import UserRole, ArtworkStatus, OrderStatus


# ── Auth ────────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: UserRole = UserRole.visitor

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Category ─────────────────────────────────────────────────────────────────

class CategoryCreate(BaseModel):
    name: str
    slug: Optional[str] = None
    sort_order: int = 0

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v):
        if not v.strip():
            raise ValueError("Name cannot be empty")
        return v.strip()


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    sort_order: Optional[int] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    sort_order: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Artwork ───────────────────────────────────────────────────────────────────

class ArtworkCreate(BaseModel):
    title: str
    description: Optional[str] = None
    medium: Optional[str] = None
    year: Optional[int] = None
    dimensions: Optional[str] = None
    category_id: Optional[int] = None
    starting_price: float
    reserve_price: Optional[float] = None
    auction_window_hours: int = 48
    image_keys: List[str] = []


class ArtworkUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    medium: Optional[str] = None
    year: Optional[int] = None
    dimensions: Optional[str] = None
    category_id: Optional[int] = None
    starting_price: Optional[float] = None
    reserve_price: Optional[float] = None
    auction_window_hours: Optional[int] = None
    image_keys: Optional[List[str]] = None


class ArtworkOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    medium: Optional[str]
    year: Optional[int]
    dimensions: Optional[str]
    starting_price: float
    reserve_price: Optional[float]
    auction_window_hours: int
    image_keys: List[str]
    status: ArtworkStatus
    rejection_reason: Optional[str]
    artist_id: str
    category_id: Optional[int]
    created_at: datetime
    updated_at: datetime
    artist: Optional[UserOut] = None
    category: Optional[CategoryOut] = None

    model_config = {"from_attributes": True}


# ── Bid ───────────────────────────────────────────────────────────────────────

class BidCreate(BaseModel):
    auction_id: int
    amount: float


class BidOut(BaseModel):
    id: int
    auction_id: int
    bidder_id: str
    amount: float
    placed_at: datetime
    bidder: Optional[UserOut] = None

    model_config = {"from_attributes": True}


# ── Auction ───────────────────────────────────────────────────────────────────

class AuctionOut(BaseModel):
    id: int
    artwork_id: int
    start_time: datetime
    end_time: datetime
    is_closed: bool
    current_price: Optional[float]
    artwork: Optional[ArtworkOut] = None
    bids: List[BidOut] = []

    model_config = {"from_attributes": True}


# ── Order ─────────────────────────────────────────────────────────────────────

class OrderOut(BaseModel):
    id: int
    auction_id: int
    collector_id: str
    amount: float
    status: OrderStatus
    stripe_payment_intent_id: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Policy ────────────────────────────────────────────────────────────────────

class PolicyUpdate(BaseModel):
    value: str


class PolicyOut(BaseModel):
    key: str
    value: str

    model_config = {"from_attributes": True}


# ── Pagination ────────────────────────────────────────────────────────────────

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
