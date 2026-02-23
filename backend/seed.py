"""
Seed the database with demo users, categories, and sample artworks.
Run: python seed.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from app.db.session import SessionLocal, engine
from app.models.models import Base, User, UserRole, Category, Policy
from app.services.auth_service import hash_password
import uuid

Base.metadata.create_all(bind=engine)

db = SessionLocal()

# Default policy
if not db.query(Policy).filter(Policy.key == "daily_bid_cap").first():
    db.add(Policy(key="daily_bid_cap", value="5"))
    db.commit()
    print("✓ Created default policy (daily_bid_cap=5)")

# Users
demo_users = [
    {"email": "admin@oag.com", "password": "admin123", "full_name": "Admin User", "role": UserRole.admin},
    {"email": "artist@oag.com", "password": "artist123", "full_name": "Jane Artist", "role": UserRole.artist},
    {"email": "artist2@oag.com", "password": "artist123", "full_name": "Carlos Painter", "role": UserRole.artist},
    {"email": "collector@oag.com", "password": "collector123", "full_name": "Bob Collector", "role": UserRole.collector},
    {"email": "collector2@oag.com", "password": "collector123", "full_name": "Alice Bidder", "role": UserRole.collector},
]

for u in demo_users:
    if not db.query(User).filter(User.email == u["email"]).first():
        user = User(
            id=str(uuid.uuid4()),
            email=u["email"],
            hashed_password=hash_password(u["password"]),
            full_name=u["full_name"],
            role=u["role"],
        )
        db.add(user)
        print(f"✓ Created user: {u['email']} ({u['role'].value})")
    else:
        print(f"  User already exists: {u['email']}")

db.commit()

# Categories
categories = [
    {"name": "Paintings", "slug": "paintings", "sort_order": 1},
    {"name": "Sculptures", "slug": "sculptures", "sort_order": 2},
    {"name": "Photography", "slug": "photography", "sort_order": 3},
    {"name": "Digital Art", "slug": "digital-art", "sort_order": 4},
    {"name": "Prints", "slug": "prints", "sort_order": 5},
    {"name": "Mixed Media", "slug": "mixed-media", "sort_order": 6},
]

for cat in categories:
    if not db.query(Category).filter(Category.slug == cat["slug"]).first():
        db.add(Category(**cat))
        print(f"✓ Created category: {cat['name']}")
    else:
        print(f"  Category already exists: {cat['name']}")

db.commit()
db.close()

print("\n🎨 Seed complete!")
print("\nDemo accounts:")
print("  admin@oag.com / admin123")
print("  artist@oag.com / artist123")
print("  collector@oag.com / collector123")
