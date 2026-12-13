
import io
import struct

import numpy as np
from PIL import Image

from stego_extractor import (
    extract_encrypted_payload,
    STEGO_MAGIC,
    STEGO_VERSION,
    STEGO_HEADER_FORMAT
)


def create_test_stego_image(payload: bytes) -> bytes:

    header = struct.pack(
        STEGO_HEADER_FORMAT,
        STEGO_MAGIC,
        STEGO_VERSION,
        len(payload)
    )

    complete_data = header + payload

    data_array = np.frombuffer(
        complete_data,
        dtype=np.uint8
    )

    bits = np.unpackbits(
        data_array,
        bitorder="big"
    )

    # Create enough RGB pixels for this test.
    pixels = np.zeros(
        (64, 64, 3),
        dtype=np.uint8
    )

    flat = pixels.reshape(-1)

    flat[:len(bits)] = (
        flat[:len(bits)] & np.uint8(254)
    ) | bits

    output = io.BytesIO()

    Image.fromarray(pixels, mode="RGB").save(
        output,
        format="PNG"
    )

    return output.getvalue()


def test_encrypted_payload_extraction():

    original_ciphertext = (
        b"\x91\x82\x73\x64"
        b"\x11\x22\x33\x44"
        b"\x55\x66\x77\x88"
    )

    stego_png = create_test_stego_image(
        original_ciphertext
    )

    extracted = extract_encrypted_payload(
        stego_png
    )

    assert extracted == original_ciphertext


def test_extracted_payload_is_not_modified():

    original_ciphertext = b"TEST_ENCRYPTED_BINARY_DATA"

    stego_png = create_test_stego_image(
        original_ciphertext
    )

    extracted = extract_encrypted_payload(
        stego_png
    )

    assert len(extracted) == len(original_ciphertext)
    assert extracted == original_ciphertext
