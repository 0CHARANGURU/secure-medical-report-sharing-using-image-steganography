import secrets

from config import settings

from utils.exceptions import ServiceAuthenticationError

INTERNAL_SECRET_HEADER = b"x-internal-api-secret"


def authenticate_internal_service(headers: list) -> None:
    """
    Authenticate incoming internal service requests.
    """

    supplied_secrets = [
        value for name, value in headers if name.lower() == INTERNAL_SECRET_HEADER
    ]

    # Reject missing and duplicate headers

    if len(supplied_secrets) != 1:

        raise ServiceAuthenticationError("Invalid internal service credentials")

    supplied_secret = supplied_secrets[0]

    expected_secret = settings.INTERNAL_API_SECRET.encode("utf-8")

    # Constant-time secret comparison

    is_authenticated = secrets.compare_digest(supplied_secret, expected_secret)

    if not is_authenticated:

        raise ServiceAuthenticationError("Invalid internal service credentials")
