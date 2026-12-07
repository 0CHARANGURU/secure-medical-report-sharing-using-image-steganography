
class SteganographyError(Exception):
    """
    Base exception for the steganography service.
    """

    def __init__(self,message: str = "Steganography service error"):
        self.message = message
        super().__init__(message)


class KeyConfigurationError(SteganographyError):
    """
    Invalid or missing encryption key configuration.
    """

    pass


class UnsupportedKeyVersionError(SteganographyError):
    """
    Requested encryption key version is unavailable.
    """

    pass


class EncryptionError(SteganographyError):
    """
    An error occurred during encryption.
    """

    pass


class DecryptionError(SteganographyError):
    """
    An error occurred during decryption.
    """

    pass


class IntegrityError(DecryptionError):
    """
    Authentication or integrity verification failed.
    """

    pass


class InvalidPayloadError(SteganographyError):
    """
    Encrypted payload is malformed or invalid.
    """

    pass


class FileValidationError(SteganographyError):
    """
    Invalid or unsupported medical report.
    """

    pass


class ImageValidationError(SteganographyError):
    """
    Invalid or unsupported image.
    """

    pass


class CapacityError(SteganographyError):
    """
    Image does not have sufficient
    embedding capacity.
    """

    pass


class EmbeddingError(SteganographyError):
    """
    Error during LSB embedding.
    """

    pass


class ExtractionError(SteganographyError):
    """
    Error during LSB extraction.
    """

    pass


class StegoPayloadNotFoundError(ExtractionError):
    """
    Image does not contain a recognized
    steganography payload.
    """

    pass


class ChecksumMismatchError(IntegrityError):
    """
    Recovered report checksum does not match.
    """

    pass


# ==========================================
# API Exceptions
# ==========================================

class ServiceAuthenticationError(
    SteganographyError
):
    """
    Missing or invalid internal service credentials.
    """

    pass


class RequestValidationError(
    SteganographyError
):
    """
    Invalid API request parameters or body.
    """

    pass


class RequestTooLargeError(
    SteganographyError
):
    """
    Request or uploaded file exceeds size limits.
    """

    pass


class UnsupportedMediaTypeError(
    SteganographyError
):
    """
    Unsupported request content type.
    """

    pass


class ServiceBusyError(
    SteganographyError
):
    """
    Maximum concurrent processing limit reached.
    """

    pass


class RequestTimeoutError(
    SteganographyError
):
    """
    Incoming request processing timed out.
    """

    pass
