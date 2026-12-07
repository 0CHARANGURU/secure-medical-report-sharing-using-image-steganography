import secrets

import pytest

from config import settings

from core.encryption import (
    encrypt_data,
    decrypt_data,
    build_report_aad,
    MAGIC_BYTES,
    FORMAT_VERSION,
)

from utils.key_manager import (
    get_encryption_key,
    get_current_key_version,
    validate_key_configuration,
)

from utils.exceptions import (
    IntegrityError,
    InvalidPayloadError,
    UnsupportedKeyVersionError,
    KeyConfigurationError,
)

# Shared test data


@pytest.fixture
def report_data():
    return (
        b"Patient Medical Report\n"
        b"Patient Name: Test Patient\n"
        b"Report Type: Blood Test\n"
        b"Result: Normal"
    )


@pytest.fixture
def report_aad():
    return build_report_aad(report_id="REPORT001", patient_id="PATIENT001")


# Test 1: Validate key size


def test_key_size():
    key = get_encryption_key()

    assert isinstance(key, bytes)

    assert len(key) == 32


# Test 2: Validate key configuration


def test_key_configuration():
    assert validate_key_configuration() is True


# Test 3: Validate current key version


def test_current_key_version():
    assert get_current_key_version() == settings.STEGO_KEY_VERSION


# Test 4: Encrypt and decrypt


def test_encryption_decryption(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    decrypted = decrypt_data(encrypted, associated_data=report_aad)

    assert decrypted == report_data


# Test 5: Ciphertext differs from plaintext


def test_ciphertext_is_different(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    assert encrypted != report_data


# Test 6: Random nonce generation


def test_random_nonce(report_data, report_aad):
    first = encrypt_data(report_data, associated_data=report_aad)

    second = encrypt_data(report_data, associated_data=report_aad)

    first_offset = 6 + first[5]

    second_offset = 6 + second[5]

    first_nonce = first[first_offset : first_offset + 12]

    second_nonce = second[second_offset : second_offset + 12]

    assert first_nonce != second_nonce

    assert first != second


# Test 7: Detect modified ciphertext


def test_ciphertext_tampering(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    tampered = bytearray(encrypted)

    ciphertext_offset = 6 + tampered[5] + 12

    tampered[ciphertext_offset] ^= 1

    with pytest.raises(IntegrityError):

        decrypt_data(bytes(tampered), associated_data=report_aad)


# Test 8: Detect modified authentication tag


def test_tag_tampering(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    tampered = bytearray(encrypted)

    tampered[-1] ^= 1

    with pytest.raises(IntegrityError):

        decrypt_data(bytes(tampered), associated_data=report_aad)


# Test 9: Detect modified nonce


def test_nonce_tampering(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    tampered = bytearray(encrypted)

    nonce_offset = 6 + tampered[5]

    tampered[nonce_offset] ^= 1

    with pytest.raises(IntegrityError):

        decrypt_data(bytes(tampered), associated_data=report_aad)


# Test 10: Reject wrong encryption key


def test_wrong_key(monkeypatch, report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    wrong_key = secrets.token_bytes(32)

    monkeypatch.setattr(settings, "SECRET_KEY", wrong_key)

    with pytest.raises(IntegrityError):

        decrypt_data(encrypted, associated_data=report_aad)


# Test 11: Reject wrong patient ID


def test_wrong_patient_id(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    wrong_aad = build_report_aad(report_id="REPORT001", patient_id="PATIENT999")

    with pytest.raises(IntegrityError):

        decrypt_data(encrypted, associated_data=wrong_aad)


# Test 12: Reject wrong report ID


def test_wrong_report_id(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    wrong_aad = build_report_aad(report_id="REPORT999", patient_id="PATIENT001")

    with pytest.raises(IntegrityError):

        decrypt_data(encrypted, associated_data=wrong_aad)


# Test 13: Reject empty plaintext


def test_empty_plaintext(report_aad):

    with pytest.raises(InvalidPayloadError):

        encrypt_data(b"", associated_data=report_aad)


# Test 14: Reject empty encrypted payload


def test_empty_payload(report_aad):

    with pytest.raises(InvalidPayloadError):

        decrypt_data(b"", associated_data=report_aad)


# Test 15: Reject invalid magic bytes


def test_invalid_magic(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    tampered = b"FAIL" + encrypted[4:]

    with pytest.raises(InvalidPayloadError):

        decrypt_data(tampered, associated_data=report_aad)


# Test 16: Reject invalid format version


def test_invalid_format_version(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    tampered = bytearray(encrypted)

    tampered[4] = 255

    with pytest.raises(InvalidPayloadError):

        decrypt_data(bytes(tampered), associated_data=report_aad)


# Test 17: Reject unsupported key version


def test_unsupported_key_version():

    with pytest.raises(UnsupportedKeyVersionError):

        get_encryption_key("unsupported999")


# Test 18: Reject truncated payload


def test_truncated_payload(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    truncated = encrypted[:10]

    with pytest.raises(InvalidPayloadError):

        decrypt_data(truncated, associated_data=report_aad)


# Test 19: Verify binary header


def test_payload_header(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    assert encrypted[:4] == MAGIC_BYTES

    assert encrypted[4] == FORMAT_VERSION


# Test 20: Preserve arbitrary binary bytes


def test_binary_data(report_aad):

    original = bytes(range(256)) * 100

    encrypted = encrypt_data(original, associated_data=report_aad)

    decrypted = decrypt_data(encrypted, associated_data=report_aad)

    assert decrypted == original


# Test 21: Reject missing metadata


def test_missing_aad(report_data):

    with pytest.raises(InvalidPayloadError):

        encrypt_data(report_data, associated_data=b"")


# Test 22: Reject invalid key length


def test_invalid_key_length(monkeypatch):

    monkeypatch.setattr(settings, "SECRET_KEY", b"invalid-key")

    with pytest.raises(KeyConfigurationError):

        get_encryption_key()


# Test 23: Reject modified key version


def test_modified_key_version(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    tampered = bytearray(encrypted)

    tampered[6] = ord("x") if tampered[6] != ord("x") else ord("y")

    with pytest.raises(UnsupportedKeyVersionError):

        decrypt_data(bytes(tampered), associated_data=report_aad)


# Test 24: Verify encryption overhead


def test_payload_size(report_data, report_aad):
    encrypted = encrypt_data(report_data, associated_data=report_aad)

    version_length = len(get_current_key_version().encode("ascii"))

    expected_size = len(report_data) + 6 + version_length + 12 + 16

    assert len(encrypted) == expected_size


# Test 25: Reject missing report identifier


def test_invalid_report_metadata():

    with pytest.raises(InvalidPayloadError):

        build_report_aad(report_id="", patient_id="PATIENT001")
