
import hashlib

import pytest

from utils.integrity import (
    generate_checksum,
    generate_checksum_hex,
    verify_checksum
)

from utils.exceptions import (
    ChecksumMismatchError,
    InvalidPayloadError
)


def test_checksum_length():

    checksum = generate_checksum(
        b"Medical report"
    )

    assert len(checksum) == 32


def test_hex_checksum_length():

    checksum = generate_checksum_hex(
        b"Medical report"
    )

    assert len(checksum) == 64


def test_checksum_matches_sha256():

    data = b"Medical report"

    assert (
        generate_checksum(data)
        == hashlib.sha256(data).digest()
    )


def test_checksum_verification():

    data = b"Medical report"

    checksum = generate_checksum(data)

    assert verify_checksum(
        data,
        checksum
    ) is True


def test_modified_data():

    checksum = generate_checksum(
        b"Original report"
    )

    with pytest.raises(ChecksumMismatchError):

        verify_checksum(
            b"Modified report",
            checksum
        )


def test_invalid_checksum_length():

    with pytest.raises(InvalidPayloadError):

        verify_checksum(
            b"Medical report",
            b"invalid"
        )


def test_invalid_checksum_data():

    with pytest.raises(InvalidPayloadError):

        generate_checksum("Not bytes")
