
import pytest

from utils.capacity_checker import (
    get_raw_capacity,
    get_payload_capacity,
    calculate_capacity,
    ensure_capacity,
    STEGO_HEADER_SIZE
)

from utils.exceptions import (
    CapacityError,
    ImageValidationError
)


def test_header_size():

    assert STEGO_HEADER_SIZE == 13


def test_raw_capacity():

    capacity = get_raw_capacity(
        1920,
        1080
    )

    assert capacity == 777600


def test_payload_capacity():

    capacity = get_payload_capacity(
        1920,
        1080
    )

    assert capacity == 777587


def test_sufficient_capacity():

    result = calculate_capacity(
        100,
        100,
        1000
    )

    assert result["fits"] is True


def test_insufficient_capacity():

    result = calculate_capacity(
        10,
        10,
        1000
    )

    assert result["fits"] is False


def test_capacity_error():

    with pytest.raises(CapacityError):

        ensure_capacity(
            10,
            10,
            1000
        )


def test_exact_capacity():

    capacity = get_payload_capacity(
        100,
        100
    )

    result = ensure_capacity(
        100,
        100,
        capacity
    )

    assert result["fits"] is True

    assert result["remaining_capacity"] == 0


def test_one_byte_over_capacity():

    capacity = get_payload_capacity(
        100,
        100
    )

    with pytest.raises(CapacityError):

        ensure_capacity(
            100,
            100,
            capacity + 1
        )


def test_invalid_image_dimensions():

    with pytest.raises(ImageValidationError):

        get_raw_capacity(
            0,
            100
        )


def test_excessive_image_pixels():

    with pytest.raises(ImageValidationError):

        get_raw_capacity(
            10000,
            10000
        )


def test_zero_payload_size():

    with pytest.raises(CapacityError):

        calculate_capacity(
            100,
            100,
            0
        )
