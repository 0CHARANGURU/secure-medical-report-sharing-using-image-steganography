import json
import secrets

from cryptography.exceptions import InvalidTag

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from utils.key_manager import get_encryption_key, get_current_key_version

from utils.exceptions import (
    EncryptionError,
    DecryptionError,
    IntegrityError,
    InvalidPayloadError,
)

# Encryption constants

MAGIC_BYTES = b"SMRS"

FORMAT_VERSION = 1

NONCE_SIZE = 12

AUTH_TAG_SIZE = 16

FIXED_HEADER_SIZE = 6

MAX_KEY_VERSION_SIZE = 32

AAD_DOMAIN = b"SMRS:AES-GCM:1\x00"


def build_report_aad(report_id: str, patient_id: str) -> bytes:
    """
    Construct deterministic authenticated metadata.
    """

    if not isinstance(report_id, str) or not report_id.strip():
        raise InvalidPayloadError("Report ID is required")

    if not isinstance(patient_id, str) or not patient_id.strip():
        raise InvalidPayloadError("Patient ID is required")

    metadata = {"report_id": report_id, "patient_id": patient_id}

    return json.dumps(
        metadata, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    ).encode("utf-8")


def build_header(key_version: str) -> bytes:
    """
    Construct the encrypted payload header.
    """

    if (
        not isinstance(key_version, str)
        or not key_version.isascii()
        or not key_version.isalnum()
    ):
        raise InvalidPayloadError("Invalid key version")

    version_bytes = key_version.encode("ascii")

    version_length = len(version_bytes)

    if not 1 <= version_length <= MAX_KEY_VERSION_SIZE:
        raise InvalidPayloadError("Invalid key version length")

    header = (
        MAGIC_BYTES + bytes([FORMAT_VERSION]) + bytes([version_length]) + version_bytes
    )

    return header


def build_authenticated_data(header: bytes, associated_data: bytes) -> bytes:
    """
    Authenticate both the header and report metadata.
    """

    return AAD_DOMAIN + header + associated_data


def encrypt_data(plaintext: bytes, *, associated_data: bytes) -> bytes:
    """
    Encrypt binary data using AES-256-GCM.

    Returns:
        Header + nonce + ciphertext + authentication tag
    """

    if not isinstance(plaintext, bytes):
        raise InvalidPayloadError("Plaintext must be bytes")

    if not plaintext:
        raise InvalidPayloadError("Plaintext cannot be empty")

    if not isinstance(associated_data, bytes) or not associated_data:
        raise InvalidPayloadError("Authenticated metadata is required")

    key_version = get_current_key_version()

    key = get_encryption_key(key_version)

    header = build_header(key_version)

    authenticated_data = build_authenticated_data(header, associated_data)

    # Fresh cryptographically secure nonce

    nonce = secrets.token_bytes(NONCE_SIZE)

    try:
        aesgcm = AESGCM(key)

        encrypted_data = aesgcm.encrypt(nonce, plaintext, authenticated_data)

    except (ValueError, OverflowError) as error:
        raise EncryptionError("Data encryption failed") from error

    return header + nonce + encrypted_data


def decrypt_data(encrypted_payload: bytes, *, associated_data: bytes) -> bytes:
    """
    Validate and decrypt an AES-256-GCM payload.

    Returns:
        Original plaintext bytes.
    """

    if not isinstance(encrypted_payload, bytes):
        raise InvalidPayloadError("Encrypted payload must be bytes")

    if not isinstance(associated_data, bytes) or not associated_data:
        raise InvalidPayloadError("Authenticated metadata is required")

    minimum_size = FIXED_HEADER_SIZE + 1 + NONCE_SIZE + AUTH_TAG_SIZE + 1

    if len(encrypted_payload) < minimum_size:
        raise InvalidPayloadError("Encrypted payload is too short")

    # Validate magic bytes

    magic = encrypted_payload[:4]

    if magic != MAGIC_BYTES:
        raise InvalidPayloadError("Invalid encrypted payload signature")

    # Validate binary format version

    format_version = encrypted_payload[4]

    if format_version != FORMAT_VERSION:
        raise InvalidPayloadError("Unsupported encrypted payload format")

    # Retrieve key version length

    version_length = encrypted_payload[5]

    if not 1 <= version_length <= MAX_KEY_VERSION_SIZE:
        raise InvalidPayloadError("Invalid key version length")

    version_start = FIXED_HEADER_SIZE

    version_end = version_start + version_length

    nonce_start = version_end

    nonce_end = nonce_start + NONCE_SIZE

    # Ensure enough bytes exist for ciphertext and tag

    if len(encrypted_payload) < nonce_end + AUTH_TAG_SIZE + 1:
        raise InvalidPayloadError("Encrypted payload is incomplete")

    # Decode key version

    try:
        key_version = encrypted_payload[version_start:version_end].decode("ascii")

    except UnicodeDecodeError as error:
        raise InvalidPayloadError("Invalid key version encoding") from error

    if not key_version.isalnum():
        raise InvalidPayloadError("Invalid key version")

    key = get_encryption_key(key_version)

    # Extract payload components

    header = encrypted_payload[:version_end]

    nonce = encrypted_payload[nonce_start:nonce_end]

    ciphertext = encrypted_payload[nonce_end:]

    authenticated_data = build_authenticated_data(header, associated_data)

    # Authenticate and decrypt the report

    try:
        aesgcm = AESGCM(key)

        plaintext = aesgcm.decrypt(nonce, ciphertext, authenticated_data)

    except InvalidTag as error:
        raise IntegrityError("Encrypted data authentication failed") from error

    except (ValueError, OverflowError) as error:
        raise DecryptionError("Data decryption failed") from error

    return plaintext
