from fastapi import APIRouter
from app.api.v1.endpoints import auth, categories, artworks, admin, bids, payments, websocket

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(categories.router)
api_router.include_router(artworks.router)
api_router.include_router(admin.router)
api_router.include_router(bids.router)
api_router.include_router(payments.router)
api_router.include_router(websocket.router)
