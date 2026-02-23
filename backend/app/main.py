import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.api.v1.router import api_router
from app.db.session import engine
from app.models import models  # ensure models are imported for table creation


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup (use Alembic migrations in production)
    models.Base.metadata.create_all(bind=engine)

    # Seed default policy
    from app.db.session import SessionLocal
    from app.models.models import Policy
    db = SessionLocal()
    try:
        if not db.query(Policy).filter(Policy.key == "daily_bid_cap").first():
            db.add(Policy(key="daily_bid_cap", value=str(settings.DAILY_BID_CAP)))
            db.commit()
    finally:
        db.close()

    yield


app = FastAPI(
    title="Online Arts Gallery API",
    version="2.0.0",
    description="OAG – React + FastAPI + PostgreSQL",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")

# Serve uploaded images locally
upload_dir = settings.UPLOAD_DIR
os.makedirs(upload_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok", "version": "2.0.0"}
