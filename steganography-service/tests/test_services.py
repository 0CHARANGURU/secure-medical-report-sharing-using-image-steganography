
import io

import numpy as np
import pytest

from PIL import Image

from services.embed_service import (
    embed_medical_report
)

from services.extract_service import (
    extract_medical_report
)

from utils.integrity import (
    generate_checksum_hex
)

from utils.capacity_checker import (
    STEGO_HEADER_SIZE
)

from core.encryption import (
    AUTH_TAG_SIZE
)

from utils.exceptions import (
    IntegrityError,
    FileValidationError,
    CapacityError,
    ImageValidationError
)


@pytest.fixture
def cover_image():

    with Image.new(
        "RGB",
        (300, 300),
        (128, 128, 128)
    ) as image:

        with io.BytesIO() as output:

            image.save(
                output,
                format="PNG"
            )

            return output.getvalue()


@pytest.fixture
def report_data():

    return (
        b"Patient Medical Report\n"
        b"Patient: Test Patient\n"
        b"Blood Test: Normal\n"
    )


@pytest.fixture
def embedded_report(
    cover_image,
    report_data
):

    return embed_medical_report(
        report_id="REPORT001",
        patient_id="PATIENT001",
        filename="medical-report.txt",
        report_data=report_data,
        cover_image_data=cover_image
    )


def test_complete_roundtrip(
    embedded_report,
    report_data
):

    extracted = extract_medical_report(
        report_id="REPORT001",
        patient_id="PATIENT001",
        stego_image_data=(
            embedded_report.stego_image
        )
    )

    assert extracted.file_data == report_data

    assert (
        extracted.filename
        == "medical-report.txt"
    )

    assert extracted.mime_type == "text/plain"

    assert extracted.file_size == len(report_data)

    assert (
        extracted.checksum
        == generate_checksum_hex(report_data)
    )


def test_embedding_metadata(
    embedded_report,
    report_data
):

    assert (
        embedded_report.report_id
        == "REPORT001"
    )

    assert (
        embedded_report.patient_id
        == "PATIENT001"
    )

    assert (
        embedded_report.original_size
        == len(report_data)
    )

    assert embedded_report.image_width == 300

    assert embedded_report.image_height == 300

    assert embedded_report.capacity["fits"] is True

    assert (
        embedded_report.stego_size
        == len(embedded_report.stego_image)
    )


def test_wrong_patient_id(
    embedded_report
):

    with pytest.raises(IntegrityError):

        extract_medical_report(
            report_id="REPORT001",
            patient_id="PATIENT999",
            stego_image_data=(
                embedded_report.stego_image
            )
        )


def test_wrong_report_id(
    embedded_report
):

    with pytest.raises(IntegrityError):

        extract_medical_report(
            report_id="REPORT999",
            patient_id="PATIENT001",
            stego_image_data=(
                embedded_report.stego_image
            )
        )


def test_different_encrypted_images(
    cover_image,
    report_data
):

    first = embed_medical_report(
        report_id="REPORT001",
        patient_id="PATIENT001",
        filename="report.txt",
        report_data=report_data,
        cover_image_data=cover_image
    )

    second = embed_medical_report(
        report_id="REPORT001",
        patient_id="PATIENT001",
        filename="report.txt",
        report_data=report_data,
        cover_image_data=cover_image
    )

    assert first.stego_image != second.stego_image

    assert (
        first.original_checksum
        == second.original_checksum
    )


def test_tampered_stego_image(
    embedded_report
):

    with Image.open(
        io.BytesIO(
            embedded_report.stego_image
        )
    ) as image:

        pixels = np.array(
            image,
            dtype=np.uint8
        )

    flat_pixels = pixels.reshape(-1)

    # Modify the final authentication tag bit

    tampered_bit_index = (
        STEGO_HEADER_SIZE
        + embedded_report.encrypted_size
        - AUTH_TAG_SIZE
    ) * 8

    flat_pixels[tampered_bit_index] ^= np.uint8(1)

    with Image.fromarray(
        pixels
    ) as image:

        with io.BytesIO() as output:

            image.save(
                output,
                format="PNG"
            )

            tampered_image = output.getvalue()

    with pytest.raises(IntegrityError):

        extract_medical_report(
            report_id="REPORT001",
            patient_id="PATIENT001",
            stego_image_data=tampered_image
        )


def test_invalid_report(
    cover_image
):

    with pytest.raises(FileValidationError):

        embed_medical_report(
            report_id="REPORT001",
            patient_id="PATIENT001",
            filename="invalid.exe",
            report_data=b"Invalid report",
            cover_image_data=cover_image
        )


def test_large_report_capacity(
    cover_image
):

    with pytest.raises(CapacityError):

        embed_medical_report(
            report_id="REPORT001",
            patient_id="PATIENT001",
            filename="report.txt",
            report_data=b"x" * 100000,
            cover_image_data=cover_image
        )


def test_pdf_report_roundtrip(
    cover_image
):

    original = (
        b"%PDF-1.4\n"
        b"Test medical report\n"
        b"%%EOF"
    )

    embedded = embed_medical_report(
        report_id="REPORT002",
        patient_id="PATIENT002",
        filename="blood-report.pdf",
        report_data=original,
        cover_image_data=cover_image
    )

    extracted = extract_medical_report(
        report_id="REPORT002",
        patient_id="PATIENT002",
        stego_image_data=embedded.stego_image
    )

    assert extracted.file_data == original

    assert (
        extracted.filename
        == "blood-report.pdf"
    )

    assert extracted.mime_type == "application/pdf"


def test_invalid_stego_image():

    with pytest.raises(ImageValidationError):

        extract_medical_report(
            report_id="REPORT001",
            patient_id="PATIENT001",
            stego_image_data=b"Invalid image"
        )
