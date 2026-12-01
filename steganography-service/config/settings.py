import os
import base64
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

HOST = os.getenv("HOST", "127.0.0.1")

PORT = int(os.getenv("PORT", "8000"))

STEGO_KEY_B64 = os.getenv("STEGO_KEY_B64")

STEGO_KEY_VERSION = os.getenv(
    "STEGO_KEY_VERSION",
    "v1"
)

INTERNAL_API_SECRET = os.getenv(
    "INTERNAL_API_SECRET"
)

MAX_REPORT_SIZE_MB = int(
    os.getenv("MAX_REPORT_SIZE_MB", "20")
)

MAX_IMAGE_SIZE_MB = int(
    os.getenv("MAX_IMAGE_SIZE_MB", "25")
)

# Validate required configuration

if not STEGO_KEY_B64:
    raise RuntimeError(
        "STEGO_KEY_B64 is missing"
    )

if not INTERNAL_API_SECRET:
    raise RuntimeError(
        "INTERNAL_API_SECRET is missing"
    )

# Decode AES secret key

try:
    SECRET_KEY = base64.b64decode(
        STEGO_KEY_B64,
        validate=True
    )

except Exception as error:
    raise RuntimeError(
        "Invalid AES key format"
    ) from error

# AES-256 requires exactly 32 bytes

if len(SECRET_KEY) != 32:
    raise RuntimeError(
        "AES-256 key must contain exactly 32 bytes"
    )