
import struct

from dataclasses import dataclass

from config import settings

from utils.file_validator import (
    validate_report
)

from utils.integrity import (
    generate_checksum,
    verify_checksum
)

from utils.exceptions import (
    InvalidPayloadError
)


# ==========================================
# Medical Report Payload Configuration
# ==========================================

PAYLOAD_MAGIC = b"MRPT"

PAYLOAD_VERSION = 1


# Binary format:
#
# 4s  = Magic bytes
# B   = Payload version
# H   = Filename length
# Q   = Original report size
# 32s = SHA-256 checksum
#
# >   = Big-endian byte order

PAYLOAD_HEADER_FORMAT = ">4sBHQ32s"

PAYLOAD_HEADER_SIZE = struct.calcsize(
    PAYLOAD_HEADER_FORMAT
)


@dataclass(frozen=True)
class MedicalReportPayload:

    filename: str

    mime_type: str

    file_data: bytes

    file_size: int

    checksum: str


def pack_report(
    filename: str,
    file_data: bytes
) -> bytes:
    """
    Package a medical report before encryption.
    """

    validate_report(
        filename,
        file_data
    )

    filename_bytes = filename.encode("utf-8")

    filename_length = len(filename_bytes)

    file_size = len(file_data)

    checksum = generate_checksum(file_data)

    header = struct.pack(
        PAYLOAD_HEADER_FORMAT,
        PAYLOAD_MAGIC,
        PAYLOAD_VERSION,
        filename_length,
        file_size,
        checksum
    )

    return (
        header
        + filename_bytes
        + file_data
    )


def unpack_report(
    payload: bytes
) -> MedicalReportPayload:
    """
    Recover the original medical report
    from a decrypted binary package.
    """

    if not isinstance(payload, bytes):
        raise InvalidPayloadError(
            "Report payload must be bytes"
        )

    if len(payload) < PAYLOAD_HEADER_SIZE:
        raise InvalidPayloadError(
            "Report payload is too short"
        )

    header = payload[:PAYLOAD_HEADER_SIZE]

    (
        magic,
        version,
        filename_length,
        file_size,
        checksum

    ) = struct.unpack(
        PAYLOAD_HEADER_FORMAT,
        header
    )

    # Validate payload signature

    if magic != PAYLOAD_MAGIC:
        raise InvalidPayloadError(
            "Invalid medical report payload signature"
        )

    # Validate payload version

    if version != PAYLOAD_VERSION:
        raise InvalidPayloadError(
            "Unsupported medical report payload version"
        )

    # Validate filename length

    if not (
        1 <= filename_length
        <= settings.MAX_FILENAME_BYTES
    ):
        raise InvalidPayloadError(
            "Invalid payload filename length"
        )

    # Validate original report size

    if not (
        1 <= file_size
        <= settings.MAX_REPORT_SIZE_BYTES
    ):
        raise InvalidPayloadError(
            "Invalid original report size"
        )

    filename_start = PAYLOAD_HEADER_SIZE

    filename_end = (
        filename_start
        + filename_length
    )

    report_end = (
        filename_end
        + file_size
    )

    # Reject truncated or unexpected extra data

    if len(payload) != report_end:
        raise InvalidPayloadError(
            "Medical report payload size mismatch"
        )

    try:
        filename = payload[
            filename_start:filename_end
        ].decode("utf-8")

    except UnicodeDecodeError as error:
        raise InvalidPayloadError(
            "Invalid payload filename encoding"
        ) from error

    file_data = payload[
        filename_end:report_end
    ]

    # Verify recovered report integrity

    verify_checksum(
        file_data,
        checksum
    )

    # Revalidate recovered file

    mime_type = validate_report(
        filename,
        file_data
    )

    return MedicalReportPayload(
        filename=filename,
        mime_type=mime_type,
        file_data=file_data,
        file_size=file_size,
        checksum=checksum.hex()
    )
