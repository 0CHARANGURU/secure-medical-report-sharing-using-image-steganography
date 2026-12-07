from fastapi import FastAPI

from fastapi.openapi.utils import get_openapi

from fastapi.exceptions import RequestValidationError as FastAPIValidationError

from starlette.exceptions import HTTPException as StarletteHTTPException

from config import settings

from routes.health_routes import router as health_router

from routes.stego_routes import router as stego_router

from middleware.request_limits import RequestSecurityMiddleware

from utils.exceptions import SteganographyError

from utils.response_handler import (
    service_exception_handler,
    validation_exception_handler,
    http_exception_handler,
    unexpected_exception_handler,
)

# ==========================================
# FastAPI Application
# ==========================================

app = FastAPI(
    title="Medical Report Steganography API",
    description=("AES Encryption and " "LSB Steganography Service"),
    version="1.0.0",
    debug=False,
    docs_url=("/docs" if settings.ENABLE_API_DOCS else None),
    redoc_url=("/redoc" if settings.ENABLE_API_DOCS else None),
    openapi_url=("/openapi.json" if settings.ENABLE_API_DOCS else None),
    swagger_ui_parameters={"persistAuthorization": False},
)


# Prevent trailing-slash redirects from exposing
# alternate paths around protected route matching

app.router.redirect_slashes = False


# ==========================================
# Security Middleware
# ==========================================

app.add_middleware(RequestSecurityMiddleware)


# ==========================================
# Exception Handlers
# ==========================================

app.add_exception_handler(SteganographyError, service_exception_handler)

app.add_exception_handler(FastAPIValidationError, validation_exception_handler)

app.add_exception_handler(StarletteHTTPException, http_exception_handler)

app.add_exception_handler(Exception, unexpected_exception_handler)


# ==========================================
# Register Routes
# ==========================================

app.include_router(health_router)

app.include_router(stego_router)


# ==========================================
# Root Endpoint
# ==========================================


@app.get("/")
def home():

    return {"success": True, "message": ("Steganography API is running")}


# ==========================================
# Swagger Internal API Authentication
# ==========================================


def custom_openapi():

    if app.openapi_schema:

        return app.openapi_schema

    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )

    components = schema.setdefault("components", {})

    security_schemes = components.setdefault("securitySchemes", {})

    security_schemes["InternalAPISecret"] = {
        "type": "apiKey",
        "in": "header",
        "name": "X-Internal-API-Secret",
    }

    app.openapi_schema = schema

    return schema


app.openapi = custom_openapi


# ==========================================
# Development Server
# ==========================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        app, host=settings.HOST, port=settings.PORT, access_log=False, workers=1
    )
