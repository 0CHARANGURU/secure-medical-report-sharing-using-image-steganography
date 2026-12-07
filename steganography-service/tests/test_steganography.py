
import io

import numpy as np
import pytest

from PIL import Image

from core.steganography import (
    embed_payload,
    extract_payload,
    build_stego_header
)

from utils.capacity_checker import (
    get_payload_capacity
)

from utils.exceptions import (
    CapacityError,
    ImageValidationError,
    InvalidPayloadError,
    ExtractionError,
    StegoPayloadNotFoundError
)


def create_png(
    width=200,
    height=200,
    mode="RGB"
):

    with Image.new(
        mode,
        (width, height),
        color=128
    ) as image:

        with io.BytesIO() as output:

            image.save(
                output,
                format="PNG"
            )

            return output.getvalue()


@pytest.fixture
def cover_image():

    return create_png()


def test_lsb_roundtrip(cover_image):

    original = b"Encrypted medical data"

    stego = embed_payload(
        cover_image,
        original
    )

    extracted = extract_payload(stego)

    assert extracted == original


def test_binary_payload(cover_image):

    original = bytes(range(256)) * 10

    stego = embed_payload(
        cover_image,
        original
    )

    assert extract_payload(stego) == original


def test_valid_png_output(cover_image):

    stego = embed_payload(
        cover_image,
        b"Encrypted report"
    )

    with Image.open(
        io.BytesIO(stego)
    ) as image:

        assert image.format == "PNG"

        assert image.mode == "RGB"

        assert image.size == (200, 200)


def test_pixel_difference(cover_image):

    stego = embed_payload(
        cover_image,
        b"Encrypted report"
    )

    with Image.open(
        io.BytesIO(cover_image)
    ) as original_image:

        original = np.array(
            original_image,
            dtype=np.int16
        )

    with Image.open(
        io.BytesIO(stego)
    ) as stego_image:

        modified = np.array(
            stego_image,
            dtype=np.int16
        )

    difference = np.abs(
        original - modified
    )

    assert difference.max() <= 1


def test_insufficient_capacity():

    cover = create_png(10, 10)

    with pytest.raises(CapacityError):

        embed_payload(
            cover,
            b"x" * 1000
        )


def test_exact_capacity(cover_image):

    capacity = get_payload_capacity(
        200,
        200
    )

    original = b"x" * capacity

    stego = embed_payload(
        cover_image,
        original
    )

    assert extract_payload(stego) == original


def test_empty_payload(cover_image):

    with pytest.raises(InvalidPayloadError):

        embed_payload(
            cover_image,
            b""
        )


def test_invalid_image():

    with pytest.raises(ImageValidationError):

        embed_payload(
            b"Invalid PNG data",
            b"Encrypted report"
        )


def test_corrupted_png():

    corrupted = (
        b"\x89PNG\r\n\x1a\n"
        b"invalid"
    )

    with pytest.raises(ImageValidationError):

        embed_payload(
            corrupted,
            b"Encrypted report"
        )


def test_normal_image_extraction(
    cover_image
):

    with pytest.raises(
        StegoPayloadNotFoundError
    ):

        extract_payload(cover_image)


def test_jpeg_rejection():

    with Image.new(
        "RGB",
        (200, 200)
    ) as image:

        with io.BytesIO() as output:

            image.save(
                output,
                format="JPEG"
            )

            jpeg = output.getvalue()

    with pytest.raises(ImageValidationError):

        embed_payload(
            jpeg,
            b"Encrypted report"
        )


def test_grayscale_cover():

    cover = create_png(
        mode="L"
    )

    original = b"Encrypted report"

    stego = embed_payload(
        cover,
        original
    )

    assert extract_payload(stego) == original


def test_invalid_stego_length(
    cover_image
):

    # Create a header declaring an impossible length

    header = build_stego_header(
        999999
    )

    with Image.open(
        io.BytesIO(cover_image)
    ) as image:

        pixels = np.array(
            image,
            dtype=np.uint8
        )

    flat_pixels = pixels.reshape(-1)

    bits = np.unpackbits(
        np.frombuffer(
            header,
            dtype=np.uint8
        )
    )

    flat_pixels[:len(bits)] = (
        flat_pixels[:len(bits)]
        & np.uint8(254)
    ) | bits

    with Image.fromarray(
        pixels
    ) as image:

        with io.BytesIO() as output:

            image.save(
                output,
                format="PNG"
            )

            invalid_stego = output.getvalue()

    with pytest.raises(ExtractionError):

        extract_payload(invalid_stego)
