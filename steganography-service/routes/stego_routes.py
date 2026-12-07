from urllib.parse import quote

from fastapi import APIRouter, Request, Response

from starlette.concurrency import run_in_threadpool

from config import settings

from services.embed_service import embed_medical_report

from services.extract_service import extract_medical_report

from core.payload import PAYLOAD_HEADER_SIZE

from core.encryption import FIXED_HEADER_SIZE, NONCE_SIZE, AUTH_TAG_SIZE

from utils.capacity_checker import (
    get_raw_capacity,
    get_payload_capacity,
    calculate_capacity,
    STEGO_HEADER_SIZE,
)

from utils.image_validator import load_png_image

from utils.file_validator import validate_filename, get_mime_type

from utils.key_manager import get_current_key_version

from utils.request_validator import (
    read_multipart_request,
    validate_identifier,
    parse_positive_integer,
)

from utils.response_handler import create_binary_response, success_response

from utils.exceptions import RequestValidationError

router = APIRouter(tags=["Steganography"])


INTERNAL_SECURITY = {"security": [{"InternalAPISecret": []}]}


def multipart_schema(properties: dict, required: list) -> dict:
    """
    Document manually parsed multipart API requests.
    """

    return {
        **INTERNAL_SECURITY,
        "requestBody": {
            "required": True,
            "content": {
                "multipart/form-data": {
                    "schema": {
                        "type": "object",
                        "properties": properties,
                        "required": required,
                    }
                }
            },
        },
    }


# ==========================================
# POST /embed
# ==========================================


@router.post(
    "/embed",
    response_class=Response,
    responses={
        200: {
            "description": "Generated stego PNG",
            "content": {
                "image/png": {"schema": {"type": "string", "format": "binary"}}
            },
        }
    },
    openapi_extra=multipart_schema(
        properties={
            "report_id": {"type": "string"},
            "patient_id": {"type": "string"},
            "report": {"type": "string", "format": "binary"},
            "cover_image": {"type": "string", "format": "binary"},
        },
        required=["report_id", "patient_id", "report", "cover_image"],
    ),
)
async def embed_report(request: Request):

    form = await read_multipart_request(
        request,
        required_fields={"report_id", "patient_id"},
        file_limits={
            "report": (settings.MAX_REPORT_SIZE_BYTES),
            "cover_image": (settings.MAX_IMAGE_SIZE_BYTES),
        },
    )

    report_id = validate_identifier(form.fields["report_id"], "report_id")

    patient_id = validate_identifier(form.fields["patient_id"], "patient_id")

    report = form.files["report"]

    cover_image = form.files["cover_image"]

    # Execute CPU-intensive processing outside
    # the asynchronous event loop

    result = await run_in_threadpool(
        embed_medical_report,
        report_id=report_id,
        patient_id=patient_id,
        filename=report.filename,
        report_data=report.data,
        cover_image_data=cover_image.data,
    )

    metadata = {
        "X-Report-ID": result.report_id,
        "X-Patient-ID": result.patient_id,
        "X-Original-Filename": quote(result.original_filename, safe=""),
        "X-Original-Mime-Type": result.mime_type,
        "X-Original-Size": result.original_size,
        "X-Original-SHA256": (result.original_checksum),
        "X-Encrypted-Size": result.encrypted_size,
        "X-Stego-Size": result.stego_size,
        "X-Image-Width": result.image_width,
        "X-Image-Height": result.image_height,
        "X-Key-Version": result.key_version,
        "X-Capacity-Usage": (result.capacity["usage_percentage"]),
    }

    return create_binary_response(
        file_data=result.stego_image,
        filename=result.stego_filename,
        mime_type="image/png",
        metadata=metadata,
    )


# ==========================================
# POST /extract
# ==========================================


@router.post(
    "/extract",
    response_class=Response,
    responses={
        200: {
            "description": "Recovered medical report",
            "content": {
                "application/pdf": {"schema": {"type": "string", "format": "binary"}},
                "text/plain": {"schema": {"type": "string", "format": "binary"}},
            },
        }
    },
    openapi_extra=multipart_schema(
        properties={
            "report_id": {"type": "string"},
            "patient_id": {"type": "string"},
            "stego_image": {"type": "string", "format": "binary"},
        },
        required=["report_id", "patient_id", "stego_image"],
    ),
)
async def extract_report(request: Request):

    form = await read_multipart_request(
        request,
        required_fields={"report_id", "patient_id"},
        file_limits={"stego_image": (settings.MAX_IMAGE_SIZE_BYTES)},
    )

    report_id = validate_identifier(form.fields["report_id"], "report_id")

    patient_id = validate_identifier(form.fields["patient_id"], "patient_id")

    stego_image = form.files["stego_image"]

    result = await run_in_threadpool(
        extract_medical_report,
        report_id=report_id,
        patient_id=patient_id,
        stego_image_data=stego_image.data,
    )

    metadata = {
        "X-Report-ID": result.report_id,
        "X-Patient-ID": result.patient_id,
        "X-Original-Size": result.file_size,
        "X-Original-SHA256": result.checksum,
    }

    return create_binary_response(
        file_data=result.file_data,
        filename=result.filename,
        mime_type=result.mime_type,
        metadata=metadata,
    )


# ==========================================
# Capacity Helper
# ==========================================


def inspect_cover_image(image_data: bytes) -> tuple[int, int]:

    with load_png_image(image_data) as image:

        return image.size


def get_encryption_overhead() -> int:

    version_length = len(get_current_key_version().encode("ascii"))

    return FIXED_HEADER_SIZE + version_length + NONCE_SIZE + AUTH_TAG_SIZE


# ==========================================
# POST /capacity
# ==========================================


@router.post(
    "/capacity",
    openapi_extra=multipart_schema(
        properties={
            "cover_image": {"type": "string", "format": "binary"},
            "report_size": {"type": "string"},
            "filename": {"type": "string"},
        },
        required=["cover_image"],
    ),
)
async def check_capacity(request: Request):

    form = await read_multipart_request(
        request,
        required_fields=set(),
        optional_fields={"report_size", "filename"},
        file_limits={"cover_image": (settings.MAX_IMAGE_SIZE_BYTES)},
    )

    cover_image = form.files["cover_image"]

    width, height = await run_in_threadpool(inspect_cover_image, cover_image.data)

    raw_capacity = get_raw_capacity(width, height)

    payload_capacity = get_payload_capacity(width, height)

    encryption_overhead = get_encryption_overhead()

    fixed_overhead = STEGO_HEADER_SIZE + PAYLOAD_HEADER_SIZE + encryption_overhead

    maximum_report_size = max(
        0, raw_capacity - fixed_overhead - settings.MAX_FILENAME_BYTES
    )

    maximum_report_size = min(maximum_report_size, settings.MAX_REPORT_SIZE_BYTES)

    data = {
        "width": width,
        "height": height,
        "total_pixels": width * height,
        "raw_capacity_bytes": raw_capacity,
        "encrypted_payload_capacity_bytes": (payload_capacity),
        "stego_header_bytes": STEGO_HEADER_SIZE,
        "report_header_bytes": PAYLOAD_HEADER_SIZE,
        "encryption_overhead_bytes": (encryption_overhead),
        "fixed_overhead_bytes": fixed_overhead,
        "maximum_filename_bytes": (settings.MAX_FILENAME_BYTES),
        "conservative_max_report_bytes": (maximum_report_size),
        "key_version": get_current_key_version(),
    }

    has_size = "report_size" in form.fields

    has_filename = "filename" in form.fields

    if has_size != has_filename:

        raise RequestValidationError(
            "report_size and filename " "must be supplied together"
        )

    if has_size and has_filename:

        report_size = parse_positive_integer(
            form.fields["report_size"], "report_size", settings.MAX_REPORT_SIZE_BYTES
        )

        filename = validate_filename(form.fields["filename"])

        get_mime_type(filename)

        filename_size = len(filename.encode("utf-8"))

        encrypted_payload_size = (
            report_size + filename_size + PAYLOAD_HEADER_SIZE + encryption_overhead
        )

        capacity = calculate_capacity(width, height, encrypted_payload_size)

        data.update(
            {
                "filename": filename,
                "filename_bytes": filename_size,
                "report_size_bytes": report_size,
                "required_capacity_bytes": (encrypted_payload_size + STEGO_HEADER_SIZE),
                "max_report_bytes_for_filename": min(
                    settings.MAX_REPORT_SIZE_BYTES,
                    max(0, raw_capacity - fixed_overhead - filename_size),
                ),
                "fits": capacity["fits"],
                "usage_percentage": (capacity["usage_percentage"]),
                "remaining_capacity_bytes": (capacity["remaining_capacity"]),
            }
        )

    return success_response("Image capacity calculated successfully", data)
