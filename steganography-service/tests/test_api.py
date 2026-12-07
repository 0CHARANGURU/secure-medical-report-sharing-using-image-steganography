import io

import hashlib

import struct

import numpy as np

import pytest

from PIL import Image

from fastapi.testclient import TestClient

from app import app

from config import settings

from utils.capacity_checker import STEGO_HEADER_SIZE

client = TestClient(app, raise_server_exceptions=False)


def auth_headers():

    return {"X-Internal-API-Secret": (settings.INTERNAL_API_SECRET)}


def create_png(width=300, height=300):

    with Image.new("RGB", (width, height), (120, 180, 210)) as image:

        with io.BytesIO() as output:

            image.save(output, format="PNG")

            return output.getvalue()


@pytest.fixture
def cover_image():

    return create_png()


@pytest.fixture
def report_data():

    return (
        b"Patient Medical Report\n" b"Patient: Test Patient\n" b"Blood Test: Normal\n"
    )


def send_embed_request(
    cover_image,
    report_data,
    filename="medical-report.txt",
    report_id="REPORT001",
    patient_id="PATIENT001",
):

    return client.post(
        "/embed",
        headers=auth_headers(),
        data={"report_id": report_id, "patient_id": patient_id},
        files={
            "report": (filename, report_data, "application/octet-stream"),
            "cover_image": ("cover.png", cover_image, "image/png"),
        },
    )


def send_extract_request(stego_image, report_id="REPORT001", patient_id="PATIENT001"):

    return client.post(
        "/extract",
        headers=auth_headers(),
        data={"report_id": report_id, "patient_id": patient_id},
        files={"stego_image": ("stego-report.png", stego_image, "image/png")},
    )


@pytest.fixture
def embedded_response(cover_image, report_data):

    response = send_embed_request(cover_image, report_data)

    assert response.status_code == 200

    return response


# ==========================================
# Embed API Tests
# ==========================================


def test_embed_success(embedded_response):

    assert embedded_response.headers["content-type"] == "image/png"

    assert embedded_response.content.startswith(b"\x89PNG\r\n\x1a\n")


def test_embed_response_metadata(embedded_response, report_data):

    headers = embedded_response.headers

    assert headers["x-report-id"] == "REPORT001"

    assert headers["x-patient-id"] == "PATIENT001"

    assert int(headers["x-original-size"]) == len(report_data)

    assert headers["x-original-sha256"] == hashlib.sha256(report_data).hexdigest()

    assert headers["x-key-version"] == (settings.STEGO_KEY_VERSION)


def test_embed_cache_control(embedded_response):

    assert embedded_response.headers["cache-control"] == "no-store"


def test_embed_missing_file(cover_image):

    response = client.post(
        "/embed",
        headers=auth_headers(),
        data={"report_id": "REPORT001", "patient_id": "PATIENT001"},
        files={"cover_image": ("cover.png", cover_image, "image/png")},
    )

    assert response.status_code == 400


def test_embed_invalid_identifier(cover_image, report_data):

    response = send_embed_request(cover_image, report_data, report_id="../REPORT001")

    assert response.status_code == 400


def test_embed_invalid_report_type(cover_image):

    response = send_embed_request(cover_image, b"Invalid report", filename="report.exe")

    assert response.status_code == 422

    assert response.json()["code"] == "INVALID_REPORT"


def test_embed_invalid_png(report_data):

    response = send_embed_request(b"Invalid PNG", report_data)

    assert response.status_code == 422

    assert response.json()["code"] == "INVALID_IMAGE"


def test_embed_insufficient_capacity():

    response = send_embed_request(create_png(10, 10), b"x" * 1000)

    assert response.status_code == 422

    assert response.json()["code"] == "INSUFFICIENT_CAPACITY"


def test_embed_empty_report(cover_image):

    response = send_embed_request(cover_image, b"")

    assert response.status_code == 400


def test_report_file_limit(monkeypatch, cover_image):

    monkeypatch.setattr(settings, "MAX_REPORT_SIZE_BYTES", 10)

    response = send_embed_request(cover_image, b"x" * 100)

    assert response.status_code == 413


def test_cover_image_file_limit(monkeypatch, cover_image, report_data):

    monkeypatch.setattr(settings, "MAX_IMAGE_SIZE_BYTES", 10)

    response = send_embed_request(cover_image, report_data)

    assert response.status_code == 413


def test_duplicate_form_field(cover_image, report_data):

    response = client.post(
        "/embed",
        headers=auth_headers(),
        data={"report_id": ["REPORT001", "REPORT002"], "patient_id": "PATIENT001"},
        files={
            "report": ("report.txt", report_data),
            "cover_image": ("cover.png", cover_image),
        },
    )

    assert response.status_code == 400


def test_unexpected_form_field(cover_image, report_data):

    response = client.post(
        "/embed",
        headers=auth_headers(),
        data={
            "report_id": "REPORT001",
            "patient_id": "PATIENT001",
            "unexpected": "value",
        },
        files={
            "report": ("report.txt", report_data),
            "cover_image": ("cover.png", cover_image),
        },
    )

    assert response.status_code == 400


# ==========================================
# Extract API Tests
# ==========================================


def test_extract_success(embedded_response, report_data):

    response = send_extract_request(embedded_response.content)

    assert response.status_code == 200

    assert response.content == report_data

    assert response.headers["content-type"].startswith("text/plain")


def test_extract_original_filename(embedded_response):

    response = send_extract_request(embedded_response.content)

    assert "medical-report.txt" in response.headers["content-disposition"]


def test_extract_checksum(embedded_response, report_data):

    response = send_extract_request(embedded_response.content)

    assert (
        response.headers["x-original-sha256"] == hashlib.sha256(report_data).hexdigest()
    )


def test_extract_wrong_patient(embedded_response):

    response = send_extract_request(embedded_response.content, patient_id="PATIENT999")

    assert response.status_code == 422

    assert response.json()["code"] == "INVALID_PAYLOAD"


def test_extract_wrong_report(embedded_response):

    response = send_extract_request(embedded_response.content, report_id="REPORT999")

    assert response.status_code == 422


def test_extract_normal_cover_image(cover_image):

    response = send_extract_request(cover_image)

    assert response.status_code == 422


def test_extract_invalid_png():

    response = send_extract_request(b"Invalid image")

    assert response.status_code == 422


def test_extract_tampered_image(embedded_response):

    with Image.open(io.BytesIO(embedded_response.content)) as image:

        pixels = np.array(image, dtype=np.uint8)

    flat_pixels = pixels.reshape(-1)

    header_bits = flat_pixels[: STEGO_HEADER_SIZE * 8] & np.uint8(1)

    header_bytes = np.packbits(header_bits, bitorder="big").tobytes()

    _, _, payload_length = struct.unpack(">4sBQ", header_bytes)

    last_payload_bit = (STEGO_HEADER_SIZE + payload_length) * 8 - 1

    flat_pixels[last_payload_bit] ^= np.uint8(1)

    with Image.fromarray(pixels) as image:

        with io.BytesIO() as output:

            image.save(output, format="PNG")

            tampered = output.getvalue()

    response = send_extract_request(tampered)

    assert response.status_code == 422

    assert response.json()["code"] == "INVALID_PAYLOAD"


def test_pdf_api_roundtrip(cover_image):

    original = b"%PDF-1.4\n" b"Test medical report\n" b"%%EOF"

    embedded = send_embed_request(cover_image, original, filename="report.pdf")

    assert embedded.status_code == 200

    extracted = send_extract_request(embedded.content)

    assert extracted.status_code == 200

    assert extracted.content == original

    assert extracted.headers["content-type"] == "application/pdf"


# ==========================================
# Capacity API Tests
# ==========================================


def test_capacity_success(cover_image):

    response = client.post(
        "/capacity",
        headers=auth_headers(),
        files={"cover_image": ("cover.png", cover_image)},
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert data["width"] == 300

    assert data["height"] == 300

    assert data["raw_capacity_bytes"] == 33750


def test_capacity_report_fits(cover_image):

    response = client.post(
        "/capacity",
        headers=auth_headers(),
        data={"report_size": "1000", "filename": "report.pdf"},
        files={"cover_image": ("cover.png", cover_image)},
    )

    assert response.status_code == 200

    assert response.json()["data"]["fits"] is True


def test_capacity_report_does_not_fit(cover_image):

    response = client.post(
        "/capacity",
        headers=auth_headers(),
        data={"report_size": "100000", "filename": "report.pdf"},
        files={"cover_image": ("cover.png", cover_image)},
    )

    assert response.status_code == 200

    assert response.json()["data"]["fits"] is False


def test_capacity_invalid_report_size(cover_image):

    response = client.post(
        "/capacity",
        headers=auth_headers(),
        data={"report_size": "-100", "filename": "report.pdf"},
        files={"cover_image": ("cover.png", cover_image)},
    )

    assert response.status_code == 400


def test_capacity_missing_filename(cover_image):

    response = client.post(
        "/capacity",
        headers=auth_headers(),
        data={"report_size": "1000"},
        files={"cover_image": ("cover.png", cover_image)},
    )

    assert response.status_code == 400


def test_malformed_multipart():

    response = client.post(
        "/embed",
        headers={
            **auth_headers(),
            "Content-Type": ("multipart/form-data; " "boundary=test"),
        },
        content=b"Invalid multipart body",
    )

    assert response.status_code == 400


def test_missing_multipart_boundary():

    response = client.post(
        "/embed",
        headers={**auth_headers(), "Content-Type": "multipart/form-data"},
        content=b"Invalid body",
    )

    assert response.status_code == 400
