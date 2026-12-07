from urllib.parse import quote

from fastapi import Request, Response

from fastapi.responses import JSONResponse

from fastapi.exceptions import RequestValidationError as FastAPIValidationError

from starlette.exceptions import HTTPException as StarletteHTTPException

from utils.exceptions import (
    SteganographyError,
    ServiceAuthenticationError,
    RequestValidationError,
    RequestTooLargeError,
    UnsupportedMediaTypeError,
    ServiceBusyError,
    RequestTimeoutError,
    FileValidationError,
    ImageValidationError,
    CapacityError,
    InvalidPayloadError,
    IntegrityError,
    DecryptionError,
    UnsupportedKeyVersionError,
    ExtractionError,
    EmbeddingError,
    EncryptionError,
    KeyConfigurationError,
)

SECURITY_HEADERS = {
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "X-Content-Type-Options": "nosniff",
}


def success_response(message: str, data: dict) -> JSONResponse:
    """
    Generate a standardized success response.
    """

    return JSONResponse(
        status_code=200,
        content={"success": True, "message": message, "data": data},
        headers=SECURITY_HEADERS,
    )


def error_response(status_code: int, code: str, message: str) -> JSONResponse:
    """
    Generate a standardized error response.
    """

    headers = SECURITY_HEADERS.copy()

    if status_code == 503:
        headers["Retry-After"] = "2"

    return JSONResponse(
        status_code=status_code,
        content={"success": False, "code": code, "message": message},
        headers=headers,
    )


def map_service_error(error: SteganographyError) -> JSONResponse:
    """
    Convert service exceptions into safe HTTP responses.
    """

    if isinstance(error, ServiceAuthenticationError):
        return error_response(
            401, "UNAUTHORIZED", "Invalid internal service credentials"
        )

    if isinstance(error, RequestTooLargeError):
        return error_response(413, "REQUEST_TOO_LARGE", error.message)

    if isinstance(error, UnsupportedMediaTypeError):
        return error_response(415, "UNSUPPORTED_MEDIA_TYPE", error.message)

    if isinstance(error, ServiceBusyError):
        return error_response(503, "SERVICE_BUSY", "Steganography service is busy")

    if isinstance(error, RequestTimeoutError):
        return error_response(408, "REQUEST_TIMEOUT", "Request upload timed out")

    if isinstance(error, RequestValidationError):
        return error_response(400, "INVALID_REQUEST", error.message)

    if isinstance(error, FileValidationError):
        return error_response(422, "INVALID_REPORT", error.message)

    if isinstance(error, ImageValidationError):
        return error_response(422, "INVALID_IMAGE", error.message)

    if isinstance(error, CapacityError):
        return error_response(422, "INSUFFICIENT_CAPACITY", error.message)

    # Do not disclose precise decryption failures

    if isinstance(
        error,
        (
            IntegrityError,
            DecryptionError,
            UnsupportedKeyVersionError,
            ExtractionError,
            InvalidPayloadError,
        ),
    ):
        return error_response(
            422,
            "INVALID_PAYLOAD",
            "Unable to recover or authenticate " "the encrypted payload",
        )

    if isinstance(error, (EncryptionError, EmbeddingError, KeyConfigurationError)):
        return error_response(
            500, "PROCESSING_ERROR", "Unable to process the medical report"
        )

    return error_response(
        500, "INTERNAL_SERVER_ERROR", "Internal steganography service error"
    )


def create_binary_response(
    *, file_data: bytes, filename: str, mime_type: str, metadata: dict | None = None
) -> Response:
    """
    Return a binary file with safe response headers.
    """

    encoded_filename = quote(filename, safe="", encoding="utf-8")

    headers = {
        **SECURITY_HEADERS,
        "Content-Disposition": ("attachment; " f"filename*=UTF-8''{encoded_filename}"),
    }

    if metadata:

        headers.update({key: str(value) for key, value in metadata.items()})

    return Response(
        content=file_data, media_type=mime_type, status_code=200, headers=headers
    )


async def service_exception_handler(request: Request, error: SteganographyError):

    return map_service_error(error)


async def validation_exception_handler(request: Request, error: FastAPIValidationError):

    return error_response(422, "VALIDATION_ERROR", "Invalid request parameters")


async def http_exception_handler(request: Request, error: StarletteHTTPException):

    messages = {
        404: "Endpoint not found",
        405: "HTTP method not allowed",
        413: "Request is too large",
        415: "Unsupported media type",
    }

    response = error_response(
        error.status_code,
        "HTTP_ERROR",
        messages.get(error.status_code, "Request could not be processed"),
    )

    if error.headers:

        response.headers.update(error.headers)

    return response


async def unexpected_exception_handler(request: Request, error: Exception):

    return error_response(
        500, "INTERNAL_SERVER_ERROR", "Internal steganography service error"
    )
