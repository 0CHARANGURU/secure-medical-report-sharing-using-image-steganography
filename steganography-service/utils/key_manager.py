
from config import settings

from utils.exceptions import (
    KeyConfigurationError,
    UnsupportedKeyVersionError
)


AES_KEY_SIZE = 32


def get_current_key_version() -> str:
    """
    Return the currently configured key version.
    """

    return settings.STEGO_KEY_VERSION


def get_encryption_key(
    key_version: str | None = None
) -> bytes:
    """
    Return the AES-256 key for a supported version.
    """

    current_version = get_current_key_version()

    if key_version is None:
        key_version = current_version

    if key_version != current_version:
        raise UnsupportedKeyVersionError(
            "Unsupported encryption key version"
        )

    key = settings.SECRET_KEY

    if not isinstance(key, bytes):
        raise KeyConfigurationError(
            "Encryption key must be bytes"
        )

    if len(key) != AES_KEY_SIZE:
        raise KeyConfigurationError(
            "AES-256 requires a 32-byte key"
        )

    return key


def validate_key_configuration() -> bool:
    """
    Verify that the current encryption key is valid.
    """

    get_encryption_key()

    return True
