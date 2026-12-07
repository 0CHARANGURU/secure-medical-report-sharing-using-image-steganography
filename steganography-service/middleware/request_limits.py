import asyncio

from config import settings

from middleware.service_auth import authenticate_internal_service

from utils.exceptions import (
    SteganographyError,
    RequestValidationError,
    RequestTooLargeError,
    UnsupportedMediaTypeError,
    ServiceBusyError,
)

from utils.response_handler import map_service_error

PROTECTED_ROUTES = {"/embed", "/extract", "/capacity"}


class RequestSecurityMiddleware:
    """
    Pure ASGI middleware for internal API security.
    """

    def __init__(self, app):

        self.app = app

        self.active_requests = 0

    def get_request_limit(self, path: str) -> int:

        limits = {
            "/embed": (settings.MAX_EMBED_REQUEST_BYTES),
            "/extract": (settings.MAX_EXTRACT_REQUEST_BYTES),
            "/capacity": (settings.MAX_CAPACITY_REQUEST_BYTES),
        }

        return limits[path]

    def validate_request_headers(self, headers: list, maximum_size: int) -> None:

        content_types = [
            value for name, value in headers if name.lower() == b"content-type"
        ]

        if len(content_types) != 1:

            raise UnsupportedMediaTypeError("multipart/form-data is required")

        media_type = content_types[0].split(b";", 1)[0].strip().lower()

        if media_type != b"multipart/form-data":

            raise UnsupportedMediaTypeError("multipart/form-data is required")

        # Reject compressed request bodies

        content_encodings = [
            value for name, value in headers if name.lower() == b"content-encoding"
        ]

        if content_encodings and (
            len(content_encodings) != 1 or content_encodings[0].lower() != b"identity"
        ):

            raise UnsupportedMediaTypeError(
                "Compressed request bodies " "are not supported"
            )

        content_lengths = [
            value for name, value in headers if name.lower() == b"content-length"
        ]

        if len(content_lengths) > 1:

            raise RequestValidationError("Invalid Content-Length header")

        if content_lengths:

            raw_length = content_lengths[0]

            if not raw_length.isdigit():

                raise RequestValidationError("Invalid Content-Length header")

            if len(raw_length) > 20:

                raise RequestTooLargeError("Request exceeds maximum size")

            content_length = int(raw_length)

            if content_length > maximum_size:

                raise RequestTooLargeError("Request exceeds maximum size")

    async def __call__(self, scope, receive, send):

        if scope["type"] != "http":

            await self.app(scope, receive, send)

            return

        path = scope.get("path", "")

        if path not in PROTECTED_ROUTES:

            await self.app(scope, receive, send)

            return

        headers = scope.get("headers", [])

        try:

            # Authenticate before reading request body

            authenticate_internal_service(headers)

            if scope.get("method") != "POST":

                await self.app(scope, receive, send)

                return

            maximum_size = self.get_request_limit(path)

            self.validate_request_headers(headers, maximum_size)

            # Check concurrency before reading uploads

            if self.active_requests >= settings.MAX_CONCURRENT_REQUESTS:

                raise ServiceBusyError("Service is busy")

        except SteganographyError as error:

            response = map_service_error(error)

            await response(scope, receive, send)

            return

        # No await between check and increment

        self.active_requests += 1

        received_bytes = 0

        async def limited_receive():

            nonlocal received_bytes

            message = await receive()

            if message["type"] == "http.request":

                received_bytes += len(message.get("body", b""))

                if received_bytes > maximum_size:

                    raise RequestTooLargeError("Request exceeds maximum size")

            return message

        try:

            await self.app(scope, limited_receive, send)

        finally:

            self.active_requests -= 1
