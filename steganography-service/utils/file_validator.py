
import unicodedata

from pathlib import PurePath

from config import settings

from utils.exceptions import (
    FileValidationError
)


def validate_filename(filename: str) -> str:
    """
    Validate the original medical report filename.
    """

    if not isinstance(filename, str):
        raise FileValidationError(
            "Filename must be a string"
        )

    if not filename or filename != filename.strip():
        raise FileValidationError(
            "Filename is required or contains "
            "invalid surrounding whitespace"
        )

    # Reject directory traversal and path separators

    if "/" in filename or "\\" in filename:
        raise FileValidationError(
            "Filename must not contain paths"
        )

    if filename in {".", ".."}:
        raise FileValidationError(
            "Invalid filename"
        )

    # Reject Windows-reserved characters

    if any(
        character in filename
        for character in '<>:"|?*'
    ):
        raise FileValidationError(
            "Filename contains invalid characters"
        )

    # Reject control and formatting characters

    if any(
        unicodedata.category(character).startswith("C")
        for character in filename
    ):
        raise FileValidationError(
            "Filename contains unsafe characters"
        )

    try:
        filename_bytes = filename.encode("utf-8")

    except UnicodeEncodeError as error:
        raise FileValidationError(
            "Invalid filename encoding"
        ) from error

    if (
        len(filename_bytes)
        > settings.MAX_FILENAME_BYTES
    ):
        raise FileValidationError(
            "Filename is too long"
        )

    return filename


def get_file_extension(filename: str) -> str:
    """
    Retrieve the lowercase file extension.
    """

    return PurePath(filename).suffix.lower()


def get_mime_type(filename: str) -> str:
    """
    Return the supported MIME type.
    """

    extension = get_file_extension(filename)

    mime_type = settings.ALLOWED_REPORT_MIME_TYPES.get(
        extension
    )

    if mime_type is None:
        raise FileValidationError(
            "Unsupported medical report type"
        )

    return mime_type


def validate_pdf(file_data: bytes) -> None:
    """
    Perform basic PDF signature validation.
    """

    if not file_data.startswith(b"%PDF-"):
        raise FileValidationError(
            "Invalid PDF file signature"
        )

    if not file_data.rstrip().endswith(b"%%EOF"):
        raise FileValidationError(
            "Invalid or incomplete PDF file"
        )


def validate_text(file_data: bytes) -> None:
    """
    Validate UTF-8 text content.
    """

    if b"\x00" in file_data:
        raise FileValidationError(
            "Text report contains null bytes"
        )

    try:
        decoded_text = file_data.decode("utf-8-sig")

    except UnicodeDecodeError as error:
        raise FileValidationError(
            "Text report must contain valid UTF-8"
        ) from error

    if not decoded_text.strip():
        raise FileValidationError(
            "Text report cannot be empty"
        )

    if any(
        unicodedata.category(character) == "Cc"
        and character not in "\n\r\t"
        for character in decoded_text
    ):
        raise FileValidationError(
            "Text report contains invalid "
            "control characters"
        )


def validate_report(
    filename: str,
    file_data: bytes
) -> str:
    """
    Validate a medical report.

    Returns:
        Validated MIME type.
    """

    validate_filename(filename)

    if not isinstance(file_data, bytes):
        raise FileValidationError(
            "Report data must be bytes"
        )

    if not file_data:
        raise FileValidationError(
            "Medical report cannot be empty"
        )

    if (
        len(file_data)
        > settings.MAX_REPORT_SIZE_BYTES
    ):
        raise FileValidationError(
            "Medical report exceeds maximum size"
        )

    extension = get_file_extension(filename)

    if (
        extension
        not in settings.ALLOWED_REPORT_EXTENSIONS
    ):
        raise FileValidationError(
            "Only PDF and TXT reports are supported"
        )

    if extension == ".pdf":
        validate_pdf(file_data)

    elif extension == ".txt":
        validate_text(file_data)

    return get_mime_type(filename)
