
import pytest

from core.payload import (
    pack_report,
    unpack_report,
    PAYLOAD_HEADER_SIZE
)

from utils.exceptions import (
    InvalidPayloadError,
    FileValidationError,
    ChecksumMismatchError
)


def test_text_report_roundtrip():

    original = b"Blood test result: Normal"

    packaged = pack_report(
        "report.txt",
        original
    )

    result = unpack_report(packaged)

    assert result.filename == "report.txt"

    assert result.file_data == original

    assert result.mime_type == "text/plain"

    assert result.file_size == len(original)


def test_pdf_payload_roundtrip():

    # Synthetic PDF signature fixture
    # Used to test binary preservation

    original = (
        b"%PDF-1.4\n"
        b"Test medical report\n"
        b"%%EOF"
    )

    packaged = pack_report(
        "report.pdf",
        original
    )

    result = unpack_report(packaged)

    assert result.filename == "report.pdf"

    assert result.file_data == original

    assert result.mime_type == "application/pdf"


def test_unicode_filename():

    filename = "medical-report-\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD.txt"

    packaged = pack_report(
        filename,
        b"Medical report"
    )

    result = unpack_report(packaged)

    assert result.filename == filename


def test_empty_report():

    with pytest.raises(FileValidationError):

        pack_report(
            "report.txt",
            b""
        )


def test_unsupported_extension():

    with pytest.raises(FileValidationError):

        pack_report(
            "report.exe",
            b"invalid"
        )


def test_invalid_pdf():

    with pytest.raises(FileValidationError):

        pack_report(
            "report.pdf",
            b"This is not a PDF"
        )


def test_path_traversal_filename():

    with pytest.raises(FileValidationError):

        pack_report(
            "../report.txt",
            b"Medical report"
        )


def test_invalid_text_encoding():

    with pytest.raises(FileValidationError):

        pack_report(
            "report.txt",
            b"\xff\xfe\xff"
        )


def test_payload_header_size():

    assert PAYLOAD_HEADER_SIZE == 47


def test_invalid_payload_signature():

    packaged = pack_report(
        "report.txt",
        b"Medical report"
    )

    tampered = b"FAIL" + packaged[4:]

    with pytest.raises(InvalidPayloadError):

        unpack_report(tampered)


def test_invalid_payload_version():

    packaged = bytearray(
        pack_report(
            "report.txt",
            b"Medical report"
        )
    )

    packaged[4] = 255

    with pytest.raises(InvalidPayloadError):

        unpack_report(bytes(packaged))


def test_truncated_payload():

    packaged = pack_report(
        "report.txt",
        b"Medical report"
    )

    with pytest.raises(InvalidPayloadError):

        unpack_report(packaged[:-1])


def test_extra_payload_data():

    packaged = pack_report(
        "report.txt",
        b"Medical report"
    )

    with pytest.raises(InvalidPayloadError):

        unpack_report(packaged + b"extra")


def test_payload_checksum_mismatch():

    packaged = bytearray(
        pack_report(
            "report.txt",
            b"Medical report"
        )
    )

    packaged[-1] ^= 1

    with pytest.raises(ChecksumMismatchError):

        unpack_report(bytes(packaged))
