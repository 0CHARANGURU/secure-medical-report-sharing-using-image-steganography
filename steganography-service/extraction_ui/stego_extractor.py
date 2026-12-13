import io
import struct
import warnings

import numpy as np
from PIL import Image, UnidentifiedImageError

# Must match Phase 6 core/steganography.py
STEGO_MAGIC = b"STEG"
STEGO_VERSION = 1

# Must match Phase 6 utils/capacity_checker.py
STEGO_HEADER_FORMAT = ">4sBQ"
STEGO_HEADER_SIZE = struct.calcsize(STEGO_HEADER_FORMAT)

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"

MAX_IMAGE_SIZE_BYTES = 25 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000

# Accommodates the Phase 6 20 MiB report limit plus
# filename, report header, AES header, nonce and tag overhead.
MAX_ENCRYPTED_PAYLOAD_BYTES = 21 * 1024 * 1024


class ExtractionError(Exception):
    """Raised when encrypted payload extraction fails."""


def validate_png(image_data: bytes) -> None:
    """Validate PNG signature and upload size."""

    if not isinstance(image_data, bytes) or not image_data:
        raise ExtractionError("No image data was provided.")

    if len(image_data) > MAX_IMAGE_SIZE_BYTES:
        raise ExtractionError("PNG exceeds the 25 MiB upload limit.")

    if not image_data.startswith(PNG_SIGNATURE):
        raise ExtractionError("Only PNG images are supported.")


def extract_encrypted_payload(image_data: bytes) -> bytes:
    """
    Extract the encrypted payload from a Phase 6 RGB LSB PNG.

    IMPORTANT:
    This function only extracts bytes.
    It never decrypts or unpacks the medical report.
    """

    validate_png(image_data)

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)

            with Image.open(io.BytesIO(image_data), formats=["PNG"]) as image:

                if image.format != "PNG":
                    raise ExtractionError("Invalid PNG image.")

                if getattr(image, "n_frames", 1) != 1:
                    raise ExtractionError("Animated PNG images are not supported.")

                width, height = image.size

                if width <= 0 or height <= 0:
                    raise ExtractionError("Invalid image dimensions.")

                if width * height > MAX_IMAGE_PIXELS:
                    raise ExtractionError("Image exceeds the 25 million pixel limit.")

                if image.mode != "RGB":
                    raise ExtractionError("Stego image must use RGB color mode.")

                image.load()

                pixels = np.array(image, dtype=np.uint8, copy=True)

    except ExtractionError:
        raise

    except (
        UnidentifiedImageError,
        OSError,
        ValueError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ) as error:
        raise ExtractionError("Unable to validate or read the PNG image.") from error

    flat_pixels = pixels.reshape(-1)

    # The outer header is 13 bytes = 104 bits.
    header_bits_count = STEGO_HEADER_SIZE * 8

    if flat_pixels.size < header_bits_count:
        raise ExtractionError("Image is too small to contain an LSB header.")

    # Extract header bits.
    header_bits = flat_pixels[:header_bits_count] & np.uint8(1)

    header_bytes = np.packbits(header_bits, bitorder="big").tobytes()

    try:
        magic, version, payload_length = struct.unpack(
            STEGO_HEADER_FORMAT, header_bytes
        )
    except struct.error as error:
        raise ExtractionError("Unable to read the LSB header.") from error

    if magic != STEGO_MAGIC:
        raise ExtractionError("No recognized Phase 6 steganography payload found.")

    if version != STEGO_VERSION:
        raise ExtractionError("Unsupported steganography version.")

    if payload_length <= 0:
        raise ExtractionError("Invalid encrypted payload length.")

    if payload_length > MAX_ENCRYPTED_PAYLOAD_BYTES:
        raise ExtractionError("Payload exceeds the configured extraction limit.")

    available_capacity = (flat_pixels.size // 8) - STEGO_HEADER_SIZE

    if payload_length > available_capacity:
        raise ExtractionError("Payload length exceeds the image capacity.")

    payload_start = header_bits_count
    payload_end = payload_start + payload_length * 8

    if payload_end > flat_pixels.size:
        raise ExtractionError("The hidden payload is incomplete.")

    # Extract encrypted payload bits.
    encrypted_bits = flat_pixels[payload_start:payload_end] & np.uint8(1)

    encrypted_payload = np.packbits(encrypted_bits, bitorder="big").tobytes()

    if len(encrypted_payload) != payload_length:
        raise ExtractionError("Extracted payload size mismatch.")

    return encrypted_payload
