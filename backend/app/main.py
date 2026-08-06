from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler
from slowapi.middleware import SlowAPIMiddleware
import logging

from app.api import router
from app.auth.routes import limiter, router as auth_router
from app.routers.meetings import router as meetings_router
from app.config import config
from app.db import Base, engine
from app.whisper_service import whisper_service
from app.diarization_service import diarization_service
from app.summarizer_service import summarizer_service
from app.decision_service import decision_service
# from app.topic_segmentation_service import topic_segmentation_service
from app.speaker_name_resolver import speaker_name_resolver  # noqa: F401 – registers singleton

# Configure global logging format
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load the primary transcription model once
    logger.info("Server Starting...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    whisper_service.load_model()
    if config.ENABLE_DIARIZATION:
        diarization_service.load_model()
    else:
        logger.info("Diarization disabled (ENABLE_DIARIZATION=false). Skipping pyannote model load.")
    logger.info("Live transcription backend ready for WebSocket connections.")
    yield
    # Shutdown
    logger.info("Server Shutting Down")


app = FastAPI(lifespan=lifespan)

# SlowAPI rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# SlowAPI middleware for rate limiting
app.add_middleware(SlowAPIMiddleware)

# Allow CORS for Chrome Extension & Web Dashboard
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include the WebSocket routing
app.include_router(router)

# Include the Auth routing
app.include_router(auth_router)

# Include the Meetings routing
app.include_router(meetings_router)
