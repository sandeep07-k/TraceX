from fastapi import APIRouter

from app.config.settings import settings
from app.database.connection import get_storage_mode


router = APIRouter()


@router.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "storage_mode": get_storage_mode(),
    }