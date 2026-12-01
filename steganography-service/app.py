from fastapi import FastAPI

from config import settings
from routes.health_routes import router as health_router

app = FastAPI(
    title="Medical Report Steganography API",
    description="AES Encryption and LSB Steganography Service",
    version="1.0.0"
)

app.include_router(health_router)


@app.get("/")
def home():
    return {
        "success": True,
        "message": "Steganography API is running"
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host=settings.HOST,
        port=settings.PORT
    )