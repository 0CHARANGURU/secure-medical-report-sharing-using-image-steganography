import asyncio
import re

from dataclasses import dataclass

from fastapi import Request

from python_multipart import MultipartParser

from python_multipart.multipart import parse_options_header

from python_multipart.exceptions import MultipartParseError

from starlette.requests import ClientDisconnect

from config import settings

from utils.exceptions import (
    RequestValidationError,
    RequestTooLargeError,
    RequestTimeoutError,
    UnsupportedMediaTypeError,
)

IDENTIFIER_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,128}$")


@dataclass(frozen=True)
class UploadedPart:

    filename: str

    data: bytes


@dataclass
class ParsedMultipart:

    fields: dict[str, str]

    files: dict[str, UploadedPart]


def validate_identifier(value: str, field_name: str) -> str:
    """
    Validate report and patient identifiers.
    """

    if not isinstance(value, str) or not IDENTIFIER_PATTERN.fullmatch(value):

        raise RequestValidationError(f"Invalid {field_name}")

    return value


def parse_positive_integer(value: str, field_name: str, maximum: int) -> int:
    """
    Validate a positive numeric form field.
    """

    if not value or not value.isascii() or not value.isdigit() or len(value) > 12:

        raise RequestValidationError(f"Invalid {field_name}")

    number = int(value)

    if not 1 <= number <= maximum:

        raise RequestValidationError(f"{field_name} is outside allowed limits")

    return number


class MemoryMultipartReader:
    """
    Strict multipart parser using bytearray storage.

    No temporary files are created by this class.
    """

    def __init__(
        self,
        *,
        required_fields: set[str],
        file_limits: dict[str, int],
        optional_fields: set[str] | None = None,
    ):

        self.required_fields = required_fields

        self.optional_fields = optional_fields or set()

        self.allowed_fields = self.required_fields | self.optional_fields

        self.file_limits = file_limits

        self.fields = {}

        self.files = {}

        self.seen_names = set()

        self.completed = False

        self.part_name = None

        self.filename = None

        self.part_data = bytearray()

        self.headers = {}

        self.header_name = bytearray()

        self.header_value = bytearray()

        self.header_bytes = 0

        self.part_limit = 0

    def on_part_begin(self):

        self.part_name = None

        self.filename = None

        self.part_data = bytearray()

        self.headers = {}

        self.header_name = bytearray()

        self.header_value = bytearray()

        self.header_bytes = 0

        self.part_limit = 0

        maximum_parts = len(self.allowed_fields) + len(self.file_limits)

        if len(self.seen_names) >= maximum_parts:

            raise RequestValidationError("Too many multipart fields")

    def count_header_bytes(self, length: int):

        self.header_bytes += length

        if self.header_bytes > settings.MAX_PART_HEADER_BYTES:

            raise RequestValidationError("Multipart headers are too large")

    def on_header_field(self, data, start, end):

        self.count_header_bytes(end - start)

        self.header_name.extend(data[start:end])

    def on_header_value(self, data, start, end):

        self.count_header_bytes(end - start)

        self.header_value.extend(data[start:end])

    def on_header_end(self):

        self.count_header_bytes(4)

        name = bytes(self.header_name).lower()

        value = bytes(self.header_value)

        if name in self.headers:

            raise RequestValidationError("Duplicate multipart header")

        self.headers[name] = value

        self.header_name.clear()

        self.header_value.clear()

    def on_headers_finished(self):

        disposition = self.headers.get(b"content-disposition")

        if not disposition:

            raise RequestValidationError("Missing multipart content disposition")

        kind, options = parse_options_header(disposition)

        if kind.lower() != b"form-data":

            raise RequestValidationError("Invalid multipart disposition")

        raw_name = options.get(b"name")

        if not raw_name:

            raise RequestValidationError("Multipart field name is required")

        try:

            name = raw_name.decode("ascii")

        except UnicodeDecodeError as error:

            raise RequestValidationError("Invalid multipart field name") from error

        if name in self.seen_names:

            raise RequestValidationError("Duplicate multipart field")

        # Reject transfer encodings

        if b"content-transfer-encoding" in self.headers:

            raise RequestValidationError(
                "Multipart transfer encodings " "are not supported"
            )

        raw_filename = options.get(b"filename")

        if name in self.file_limits:

            if not raw_filename:

                raise RequestValidationError(f"{name} must be an uploaded file")

            try:

                self.filename = raw_filename.decode("utf-8")

            except UnicodeDecodeError as error:

                raise RequestValidationError(
                    "Invalid uploaded filename encoding"
                ) from error

            self.part_limit = self.file_limits[name]

        elif name in self.allowed_fields:

            if raw_filename is not None:

                raise RequestValidationError(f"{name} must be a text field")

            self.part_limit = settings.MAX_FORM_FIELD_BYTES

        else:

            raise RequestValidationError("Unexpected multipart field")

        self.part_name = name

        self.seen_names.add(name)

    def on_part_data(self, data, start, end):

        if self.part_name is None:

            raise RequestValidationError("Invalid multipart data")

        incoming_length = end - start

        if len(self.part_data) + incoming_length > self.part_limit:

            raise RequestTooLargeError(
                f"{self.part_name} exceeds " "maximum allowed size"
            )

        self.part_data.extend(data[start:end])

    def on_part_end(self):

        if self.part_name is None:

            raise RequestValidationError("Invalid multipart part")

        data = bytes(self.part_data)

        if self.part_name in self.file_limits:

            if not data:

                raise RequestValidationError(f"{self.part_name} cannot be empty")

            self.files[self.part_name] = UploadedPart(filename=self.filename, data=data)

        else:

            try:

                value = data.decode("utf-8")

            except UnicodeDecodeError as error:

                raise RequestValidationError("Invalid form field encoding") from error

            self.fields[self.part_name] = value

        self.part_data.clear()

    def on_end(self):

        self.completed = True

    def get_callbacks(self):

        return {
            "on_part_begin": self.on_part_begin,
            "on_header_field": self.on_header_field,
            "on_header_value": self.on_header_value,
            "on_header_end": self.on_header_end,
            "on_headers_finished": (self.on_headers_finished),
            "on_part_data": self.on_part_data,
            "on_part_end": self.on_part_end,
            "on_end": self.on_end,
        }

    def get_result(self) -> ParsedMultipart:

        if not self.completed:

            raise RequestValidationError("Incomplete multipart request")

        missing_fields = self.required_fields - set(self.fields)

        missing_files = set(self.file_limits) - set(self.files)

        if missing_fields or missing_files:

            missing = sorted(missing_fields | missing_files)

            raise RequestValidationError(
                "Missing required fields: " + ", ".join(missing)
            )

        return ParsedMultipart(fields=self.fields, files=self.files)


async def read_multipart_request(
    request: Request,
    *,
    required_fields: set[str],
    file_limits: dict[str, int],
    optional_fields: set[str] | None = None,
) -> ParsedMultipart:
    """
    Read and validate multipart request in memory.
    """

    content_type = request.headers.get("content-type", "")

    try:

        media_type, options = parse_options_header(content_type)

        boundary = options.get(b"boundary")

    except (ValueError, TypeError) as error:

        raise RequestValidationError("Invalid multipart Content-Type") from error

    if media_type.lower() != b"multipart/form-data":

        raise UnsupportedMediaTypeError("multipart/form-data is required")

    if (
        not boundary
        or len(boundary) > 70
        or any(character < 32 or character > 126 for character in boundary)
    ):

        raise RequestValidationError("Invalid multipart boundary")

    reader = MemoryMultipartReader(
        required_fields=required_fields,
        optional_fields=optional_fields,
        file_limits=file_limits,
    )

    try:

        parser = MultipartParser(boundary, reader.get_callbacks())

        async with asyncio.timeout(settings.REQUEST_TIMEOUT_SECONDS):

            async for chunk in request.stream():

                if chunk:

                    parser.write(chunk)

                # Allow timeout and other tasks to run

                await asyncio.sleep(0)

        parser.finalize()

        return reader.get_result()

    except TimeoutError as error:

        raise RequestTimeoutError("Request upload timed out") from error

    except ClientDisconnect as error:

        raise RequestValidationError("Client disconnected during upload") from error

    except (MultipartParseError, ValueError) as error:

        raise RequestValidationError("Malformed multipart request") from error
