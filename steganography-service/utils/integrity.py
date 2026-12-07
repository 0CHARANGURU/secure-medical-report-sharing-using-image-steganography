
import hashlib
import hmac

from utils.exceptions import (
    InvalidPayloadError,
    ChecksumMismatchError
)


SHA256_DIGEST_SIZE = 32


def generate_checksum(
    data: bytes
) -> bytes:
    """
    Generate raw SHA-256 checksum.

    Returns:
        32-byte binary digest.
    """

    if not isinstance(data, bytes):
        raise InvalidPayloadError(
            "Checksum data must be bytes"
        )

    return hashlib.sha256(data).digest()


def generate_checksum_hex(
    data: bytes
) -> str:
    """
    Generate hexadecimal SHA-256 checksum.

    Returns:
        64-character hexadecimal digest.
    """

    return generate_checksum(data).hex()


def verify_checksum(
    data: bytes,
    expected_checksum: bytes
) -> bool:
    """
    Verify the recovered report checksum.
    """

    if not isinstance(expected_checksum, bytes):
        raise InvalidPayloadError(
            "Expected checksum must be bytes"
        )

    if len(expected_checksum) != SHA256_DIGEST_SIZE:
        raise InvalidPayloadError(
            "Invalid SHA-256 checksum length"
        )

    actual_checksum = generate_checksum(data)

    if not hmac.compare_digest(
        actual_checksum,
        expected_checksum
    ):
        raise ChecksumMismatchError(
            "Medical report checksum mismatch"
        )

    return True
