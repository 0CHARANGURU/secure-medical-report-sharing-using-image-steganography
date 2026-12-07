
import io
import struct

import numpy as np

from PIL import Image

from config import settings

from utils.image_validator import (
    load_png_image
)

from utils.capacity_checker import (
    STEGO_HEADER_FORMAT,
    STEGO_HEADER_SIZE,
    ensure_capacity,
    get_payload_capacity,
    get_max_encrypted_payload_size
)

from utils.exceptions import (
    EmbeddingError,
    ExtractionError,
    InvalidPayloadError,
    ImageValidationError,
    StegoPayloadNotFoundError
)


# ==========================================
# Steganography Configuration
# ==========================================

STEGO_MAGIC = b"STEG"

STEGO_VERSION = 1


def build_stego_header(
    payload_length: int
) -> bytes:
    """
    Construct the outer LSB payload header.
    """

    if (
        not isinstance(payload_length, int)
        or payload_length <= 0
    ):
        raise InvalidPayloadError(
            "Invalid encrypted payload length"
        )

    return struct.pack(
        STEGO_HEADER_FORMAT,
        STEGO_MAGIC,
        STEGO_VERSION,
        payload_length
    )


def embed_payload(
    cover_image_data: bytes,
    encrypted_payload: bytes
) -> bytes:
    """
    Embed encrypted binary data into
    a lossless RGB PNG image.

    Returns:
        Stego PNG image bytes.
    """

    if not isinstance(encrypted_payload, bytes):
        raise InvalidPayloadError(
            "Encrypted payload must be bytes"
        )

    if not encrypted_payload:
        raise InvalidPayloadError(
            "Encrypted payload cannot be empty"
        )

    # Validate and load cover image

    image = load_png_image(
        cover_image_data
    )

    try:

        width, height = image.size

        # Validate available embedding capacity

        ensure_capacity(
            width,
            height,
            len(encrypted_payload)
        )

        # Construct outer stego payload

        header = build_stego_header(
            len(encrypted_payload)
        )

        complete_payload = (
            header
            + encrypted_payload
        )

        # Convert image into writable pixel array

        pixels = np.array(
            image,
            dtype=np.uint8,
            copy=True
        )

        flat_pixels = pixels.reshape(-1)

        # Convert payload bytes into individual bits

        payload_array = np.frombuffer(
            complete_payload,
            dtype=np.uint8
        )

        payload_bits = np.unpackbits(
            payload_array,
            bitorder="big"
        )

        number_of_bits = payload_bits.size

        # Clear original least significant bits
        # and insert encrypted payload bits

        flat_pixels[:number_of_bits] = (
            flat_pixels[:number_of_bits]
            & np.uint8(254)
        ) | payload_bits

        # Reconstruct RGB image

        with Image.fromarray(pixels) as stego_image:

            # Save lossless PNG to memory

            with io.BytesIO() as output:

                stego_image.save(
                    output,
                    format="PNG",
                    compress_level=6
                )

                if (
                    output.tell()
                    > settings.MAX_IMAGE_SIZE_BYTES
                ):
                    raise ImageValidationError(
                        "Generated stego PNG exceeds "
                        "maximum image file size"
                    )

                return output.getvalue()

    except (ValueError, OSError) as error:

        raise EmbeddingError(
            "Unable to embed encrypted payload"
        ) from error

    finally:
        image.close()


def extract_payload(
    stego_image_data: bytes
) -> bytes:
    """
    Extract the encrypted binary payload
    from an RGB stego PNG image.
    """

    image = load_png_image(
        stego_image_data,
        require_rgb=True
    )

    try:

        width, height = image.size

        # Read RGB pixels

        pixels = np.array(
            image,
            dtype=np.uint8
        )

        flat_pixels = pixels.reshape(-1)

        header_bits_count = (
            STEGO_HEADER_SIZE * 8
        )

        # Ensure the image can hold a header

        if flat_pixels.size < header_bits_count:
            raise StegoPayloadNotFoundError(
                "Image is too small to contain "
                "a steganography payload"
            )

        # Extract the LSB header

        header_bits = (
            flat_pixels[:header_bits_count]
            & np.uint8(1)
        )

        header_bytes = np.packbits(
            header_bits,
            bitorder="big"
        ).tobytes()

        (
            magic,
            version,
            payload_length

        ) = struct.unpack(
            STEGO_HEADER_FORMAT,
            header_bytes
        )

        # Validate steganography signature

        if magic != STEGO_MAGIC:
            raise StegoPayloadNotFoundError(
                "No recognized steganography "
                "payload found"
            )

        if version != STEGO_VERSION:
            raise ExtractionError(
                "Unsupported steganography version"
            )

        if payload_length <= 0:
            raise ExtractionError(
                "Invalid hidden payload length"
            )

        # Prevent oversized extraction requests

        if (
            payload_length
            > get_max_encrypted_payload_size()
        ):
            raise ExtractionError(
                "Hidden payload exceeds "
                "configured size limits"
            )

        available_capacity = get_payload_capacity(
            width,
            height
        )

        if payload_length > available_capacity:
            raise ExtractionError(
                "Hidden payload exceeds "
                "image capacity"
            )

        # Calculate payload bit positions

        payload_start = header_bits_count

        payload_end = (
            payload_start
            + payload_length * 8
        )

        if payload_end > flat_pixels.size:
            raise ExtractionError(
                "Hidden payload is incomplete"
            )

        # Extract encrypted payload bits

        encrypted_bits = (
            flat_pixels[
                payload_start:payload_end
            ]
            & np.uint8(1)
        )

        encrypted_payload = np.packbits(
            encrypted_bits,
            bitorder="big"
        ).tobytes()

        if len(encrypted_payload) != payload_length:
            raise ExtractionError(
                "Extracted payload size mismatch"
            )

        return encrypted_payload

    except (ValueError, struct.error) as error:

        raise ExtractionError(
            "Unable to extract encrypted payload"
        ) from error

    finally:
        image.close()
