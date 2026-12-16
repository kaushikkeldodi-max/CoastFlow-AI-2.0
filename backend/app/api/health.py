from datetime import datetime, timezone
from fastapi import APIRouter
from app.config import settings
from app.services.ais_service import _is_valid_api_key

router = APIRouter(tags=["Health"])


@router.get("/health", summary="Service Health Check")
async def health_check():
    """
    Returns system health status, active configuration mode, and server timestamp.
    """
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database_configured": bool(settings.DATABASE_URL),
        "ais_stream_configured": _is_valid_api_key(settings.AISSTREAM_API_KEY),
    }

