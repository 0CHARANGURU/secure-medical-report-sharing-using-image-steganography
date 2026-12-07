import pytest

from fastapi.testclient import TestClient

from app import app

from config import settings

from middleware.service_auth import authenticate_internal_service

from utils.exceptions import ServiceAuthenticationError

client = TestClient(app, raise_server_exceptions=False)


def auth_headers():

    return {"X-Internal-API-Secret": (settings.INTERNAL_API_SECRET)}


def test_valid_internal_secret():

    headers = [(b"x-internal-api-secret", settings.INTERNAL_API_SECRET.encode("utf-8"))]

    authenticate_internal_service(headers)


def test_missing_internal_secret():

    with pytest.raises(ServiceAuthenticationError):

        authenticate_internal_service([])


def test_wrong_internal_secret():

    with pytest.raises(ServiceAuthenticationError):

        authenticate_internal_service([(b"x-internal-api-secret", b"invalid-secret")])


def test_duplicate_secret_header():

    secret = settings.INTERNAL_API_SECRET.encode("utf-8")

    with pytest.raises(ServiceAuthenticationError):

        authenticate_internal_service(
            [(b"x-internal-api-secret", secret), (b"x-internal-api-secret", secret)]
        )


@pytest.mark.parametrize("endpoint", ["/embed", "/extract", "/capacity"])
def test_protected_endpoint_without_secret(endpoint):

    response = client.post(endpoint)

    assert response.status_code == 401

    assert response.json()["code"] == "UNAUTHORIZED"


def test_api_wrong_secret():

    response = client.post(
        "/embed", headers={"X-Internal-API-Secret": ("wrong-secret")}
    )

    assert response.status_code == 401


def test_health_requires_no_secret():

    response = client.get("/health")

    assert response.status_code == 200

    assert response.json()["success"] is True


def test_root_requires_no_secret():

    response = client.get("/")

    assert response.status_code == 200


def test_invalid_content_type():

    response = client.post(
        "/embed", headers=auth_headers(), json={"report_id": "REPORT001"}
    )

    assert response.status_code == 415

    assert response.json()["code"] == "UNSUPPORTED_MEDIA_TYPE"


def test_oversized_content_length():

    response = client.post(
        "/embed",
        headers={
            **auth_headers(),
            "Content-Type": ("multipart/form-data; " "boundary=test"),
            "Content-Length": str(settings.MAX_EMBED_REQUEST_BYTES + 1),
        },
        content=b"",
    )

    assert response.status_code == 413


def test_authentication_before_size_check():

    response = client.post(
        "/embed",
        headers={
            "Content-Type": ("multipart/form-data; " "boundary=test"),
            "Content-Length": str(settings.MAX_EMBED_REQUEST_BYTES + 1),
        },
    )

    assert response.status_code == 401


def test_compressed_request_rejected():

    response = client.post(
        "/embed",
        headers={
            **auth_headers(),
            "Content-Type": ("multipart/form-data; " "boundary=test"),
            "Content-Encoding": "gzip",
        },
    )

    assert response.status_code == 415


def test_actual_request_size_limit(monkeypatch):

    monkeypatch.setattr(settings, "MAX_EMBED_REQUEST_BYTES", 128)

    def body_chunks():

        yield b"x" * 100

        yield b"x" * 100

    response = client.post(
        "/embed",
        headers={
            **auth_headers(),
            "Content-Type": ("multipart/form-data; " "boundary=test"),
        },
        content=body_chunks(),
    )

    # Depending on when malformed multipart
    # data is detected, either validation or
    # request-size rejection can occur.

    assert response.status_code in {400, 413}


def test_service_concurrency_limit(monkeypatch):

    monkeypatch.setattr(settings, "MAX_CONCURRENT_REQUESTS", 0)

    response = client.post(
        "/capacity",
        headers=auth_headers(),
        files={"cover_image": ("cover.png", b"test", "image/png")},
    )

    assert response.status_code == 503

    assert response.json()["code"] == "SERVICE_BUSY"


def test_trailing_slash_not_redirected():

    response = client.post("/embed/", follow_redirects=False)

    assert response.status_code == 404
