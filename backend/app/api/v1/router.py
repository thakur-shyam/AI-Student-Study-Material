from fastapi import APIRouter

from app.api.v1 import ai_generation, chat, dashboard, documents, saved, subjects, users

api_router = APIRouter()
api_router.include_router(users.router)
api_router.include_router(subjects.router)
api_router.include_router(documents.router)
api_router.include_router(chat.router)
api_router.include_router(ai_generation.router)
api_router.include_router(saved.router)
api_router.include_router(dashboard.router)
