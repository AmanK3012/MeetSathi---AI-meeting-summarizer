import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # Database
    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "postgresql+asyncpg://postgres@localhost:5432/meetsaathi"
    )

    # Auth / JWT
    SECRET_KEY = os.getenv("SECRET_KEY")  # required — never hardcoded
    ALGORITHM = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

    # Google OAuth
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
    GOOGLE_REDIRECT_URI = os.getenv(
        "GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/google/callback"
    )

    # Mail (MAIL_PASSWORD read only from .env — never hardcoded)
    MAIL_USERNAME = os.getenv("MAIL_USERNAME", "meetsathii@gmail.com")
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
    MAIL_FROM = os.getenv("MAIL_FROM", "meetsathii@gmail.com")
    MAIL_SERVER = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    MAIL_PORT = int(os.getenv("MAIL_PORT", "587"))

    # Frontend
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

    # Whisper Model configuration
    MODEL_SIZE = os.getenv("WHISPER_MODEL_SIZE", "base.en")
    DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
    COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
    BEAM_SIZE = int(os.getenv("WHISPER_BEAM_SIZE", "5"))
    CONDITION_ON_PREVIOUS_TEXT = os.getenv("WHISPER_CONDITION_ON_PREVIOUS_TEXT", "true").lower() == "true"
    
    # HuggingFace Token (Required for pyannote)
    HF_TOKEN = os.getenv("HF_TOKEN", None)

    # Diarization toggle (set to "false" to skip pyannote for faster processing)
    ENABLE_DIARIZATION = os.getenv("ENABLE_DIARIZATION", "true").lower() == "true"

    # Summarizer configuration
    SUMMARIZER_MODEL = os.getenv("SUMMARIZER_MODEL", "facebook/bart-large-cnn")
    SUMMARY_INTERVAL_SECONDS = float(os.getenv("SUMMARY_INTERVAL_SECONDS", "60.0"))

    # Decision configuration
    DECISION_MODEL = os.getenv("DECISION_MODEL", "google/flan-t5-base")
    DECISION_INTERVAL_SECONDS = float(os.getenv("DECISION_INTERVAL_SECONDS", "45.0"))
    
    # Topic configuration
    TOPIC_EMBEDDING_MODEL = os.getenv("TOPIC_EMBEDDING_MODEL", "all-MiniLM-L6-v2")
    TOPIC_INTERVAL_SECONDS = float(os.getenv("TOPIC_INTERVAL_SECONDS", "45.0"))
    TOPIC_SIMILARITY_THRESHOLD = float(os.getenv("TOPIC_SIMILARITY_THRESHOLD", "0.6"))

    # Speaker Name Resolver configuration
    SPEAKER_RESOLVER_CONFIDENCE_THRESHOLD = float(os.getenv("SPEAKER_RESOLVER_CONFIDENCE_THRESHOLD", "0.3"))
    SPEAKER_TIMELINE_WINDOW_SEC = float(os.getenv("SPEAKER_TIMELINE_WINDOW_SEC", "15.0"))

config = Config()
