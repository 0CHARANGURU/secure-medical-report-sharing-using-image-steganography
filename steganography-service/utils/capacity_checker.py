
import struct

from config import settings

from utils.image_validator import (
    validate_image_dimensions
)

from utils.exceptions import (
    CapacityError
)


# 4-byte magic
# 1-byte format version
# 8-byte encrypted payload length

STEGO_HEADER_FORMAT = ">4sBQ"

STEGO_HEADER_SIZE = struct.calcsize(
    STEGO_HEADER_FORMAT
)


BITS_PER_PIXEL = 3


def get_raw_capacity(
    width: int,
    height: int
) -> int:
    """
    Return total RGB LSB capacity in bytes.
    """

    validate_image_dimensions(
        width,
        height
    )

    return (
        width
        * height
        * BITS_PER_PIXEL
    ) // 8


def get_payload_capacity(
    width: int,
    height: int
) -> int:
    """
    Return usable encrypted payload capacity.
    """

    raw_capacity = get_raw_capacity(
        width,
        height
    )

    return max(
        0,
        raw_capacity - STEGO_HEADER_SIZE
    )


def get_max_encrypted_payload_size() -> int:
    """
    Maximum encrypted payload accepted
    by the configured report limits.

    Report header: 47 bytes
    AES header: 6 bytes
    Maximum key version: 32 bytes
    Nonce: 12 bytes
    Authentication tag: 16 bytes
    """

    return (
        settings.MAX_REPORT_SIZE_BYTES
        + settings.MAX_FILENAME_BYTES
        + 47
        + 6
        + 32
        + 12
        + 16
    )


def calculate_capacity(
    width: int,
    height: int,
    payload_size: int
) -> dict:
    """
    Calculate embedding capacity details.
    """

    if (
        not isinstance(payload_size, int)
        or isinstance(payload_size, bool)
        or payload_size <= 0
    ):
        raise CapacityError(
            "Payload size must be a positive integer"
        )

    raw_capacity = get_raw_capacity(
        width,
        height
    )

    available_capacity = get_payload_capacity(
        width,
        height
    )

    required_bytes = (
        STEGO_HEADER_SIZE
        + payload_size
    )

    fits = (
        payload_size <= available_capacity
    )

    usage_percentage = (
        required_bytes / raw_capacity * 100
        if raw_capacity > 0
        else 0
    )

    return {
        "width": width,

        "height": height,

        "total_pixels": width * height,

        "raw_capacity": raw_capacity,

        "header_size": STEGO_HEADER_SIZE,

        "available_capacity": available_capacity,

        "payload_size": payload_size,

        "required_bytes": required_bytes,

        "remaining_capacity": max(
            0,
            available_capacity - payload_size
        ),

        "usage_percentage": round(
            usage_percentage,
            2
        ),

        "fits": fits
    }


def ensure_capacity(
    width: int,
    height: int,
    payload_size: int
) -> dict:
    """
    Raise an exception when the image
    has insufficient embedding capacity.
    """

    details = calculate_capacity(
        width,
        height,
        payload_size
    )

    if (
        payload_size
        > get_max_encrypted_payload_size()
    ):
        raise CapacityError(
            "Encrypted payload exceeds "
            "configured report limits"
        )

    if not details["fits"]:
        raise CapacityError(
            "Insufficient image capacity. "
            f"Required: {payload_size} bytes. "
            f"Available: "
            f"{details['available_capacity']} bytes."
        )

    return details
