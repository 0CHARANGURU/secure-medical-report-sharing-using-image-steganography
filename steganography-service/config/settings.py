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


# Validate key version

if (
    not STEGO_KEY_VERSION
    or len(STEGO_KEY_VERSION) > 32
    or not STEGO_KEY_VERSION.isascii()
    or not STEGO_KEY_VERSION.isalnum()
):
    raise RuntimeError(
        "Invalid STEGO_KEY_VERSION"
    )


# Validate internal API secret length

if len(INTERNAL_API_SECRET) < 32:
    raise RuntimeError(
        "INTERNAL_API_SECRET must contain "
        "at least 32 characters"
    )


# Validate application port

if not 1 <= PORT <= 65535:
    raise RuntimeError(
        "PORT must be between 1 and 65535"
    )


# Validate upload size configuration

if MAX_REPORT_SIZE_MB <= 0:
    raise RuntimeError(
        "MAX_REPORT_SIZE_MB must be positive"
    )

if MAX_IMAGE_SIZE_MB <= 0:
    raise RuntimeError(
        "MAX_IMAGE_SIZE_MB must be positive"
    )


# Convert size limits into bytes

MAX_REPORT_SIZE_BYTES = (
    MAX_REPORT_SIZE_MB * 1024 * 1024
)

MAX_IMAGE_SIZE_BYTES = (
    MAX_IMAGE_SIZE_MB * 1024 * 1024
)


# ==========================================
# Image Steganography Configuration
# ==========================================

MAX_IMAGE_PIXELS = int(
    os.getenv(
        "MAX_IMAGE_PIXELS",
        "25000000"
    )
)

MAX_FILENAME_BYTES = int(
    os.getenv(
        "MAX_FILENAME_BYTES",
        "255"
    )
)


# Validate maximum image pixels

if not 1 <= MAX_IMAGE_PIXELS <= 25000000:
    raise RuntimeError(
        "MAX_IMAGE_PIXELS must be "
        "between 1 and 25000000"
    )


# Validate filename length

if not 1 <= MAX_FILENAME_BYTES <= 255:
    raise RuntimeError(
        "MAX_FILENAME_BYTES must be "
        "between 1 and 255"
    )


# Supported medical report formats

ALLOWED_REPORT_EXTENSIONS = {
    ".pdf",
    ".txt"
}


ALLOWED_REPORT_MIME_TYPES = {
    ".pdf": "application/pdf",
    ".txt": "text/plain"
}


# Maximum supported PNG dimensions

MAX_IMAGE_WIDTH = 10000

MAX_IMAGE_HEIGHT = 10000


# ==========================================
# Internal API Configuration
# ==========================================

MAX_REQUEST_OVERHEAD_KB = int(
    os.getenv(
        "MAX_REQUEST_OVERHEAD_KB",
        "256"
    )
)

MAX_CONCURRENT_REQUESTS = int(
    os.getenv(
        "MAX_CONCURRENT_REQUESTS",
        "2"
    )
)

REQUEST_TIMEOUT_SECONDS = int(
    os.getenv(
        "REQUEST_TIMEOUT_SECONDS",
        "60"
    )
)

ENABLE_API_DOCS = (
    os.getenv(
        "ENABLE_API_DOCS",
        "true"
    ).strip().lower() == "true"
)


# Validate request overhead

if not 64 <= MAX_REQUEST_OVERHEAD_KB <= 1024:
    raise RuntimeError(
        "Invalid MAX_REQUEST_OVERHEAD_KB"
    )


# Validate concurrent processing limit

if not 1 <= MAX_CONCURRENT_REQUESTS <= 4:
    raise RuntimeError(
        "Invalid MAX_CONCURRENT_REQUESTS"
    )


# Validate request timeout

if not 5 <= REQUEST_TIMEOUT_SECONDS <= 300:
    raise RuntimeError(
        "Invalid REQUEST_TIMEOUT_SECONDS"
    )


# Convert request overhead to bytes

MAX_REQUEST_OVERHEAD_BYTES = (
    MAX_REQUEST_OVERHEAD_KB * 1024
)


# Maximum text field size

MAX_FORM_FIELD_BYTES = 1024


# Maximum multipart header size per part

MAX_PART_HEADER_BYTES = 8192


# Maximum multipart request sizes

MAX_EMBED_REQUEST_BYTES = (
    MAX_REPORT_SIZE_BYTES
    + MAX_IMAGE_SIZE_BYTES
    + MAX_REQUEST_OVERHEAD_BYTES
)

MAX_EXTRACT_REQUEST_BYTES = (
    MAX_IMAGE_SIZE_BYTES
    + MAX_REQUEST_OVERHEAD_BYTES
)

MAX_CAPACITY_REQUEST_BYTES = (
    MAX_IMAGE_SIZE_BYTES
    + MAX_REQUEST_OVERHEAD_BYTES
)
