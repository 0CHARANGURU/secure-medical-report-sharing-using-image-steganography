import io

from PIL import Image, UnidentifiedImageError

from config import settings

from utils.exceptions import ImageValidationError

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def validate_image_dimensions(width: int, height: int) -> None:
    """
    Validate dimensions and total image pixels.
    """

    if width <= 0 or height <= 0:
        raise ImageValidationError("Invalid image dimensions")

    if width > settings.MAX_IMAGE_WIDTH:
        raise ImageValidationError("Image width exceeds maximum limit")

    if height > settings.MAX_IMAGE_HEIGHT:
        raise ImageValidationError("Image height exceeds maximum limit")

    if width * height > settings.MAX_IMAGE_PIXELS:
        raise ImageValidationError("Image exceeds maximum pixel limit")


def validate_png_bytes(image_data: bytes) -> None:
    """
    Validate image size and PNG signature.
    """

    if not isinstance(image_data, bytes):
        raise ImageValidationError("Image data must be bytes")

    if not image_data:
        raise ImageValidationError("Image cannot be empty")

    if len(image_data) > settings.MAX_IMAGE_SIZE_BYTES:
        raise ImageValidationError("Image exceeds maximum file size")

    if not image_data.startswith(PNG_SIGNATURE):
        raise ImageValidationError("Only valid PNG images are supported")


def load_png_image(image_data: bytes, *, require_rgb: bool = False) -> Image.Image:
    """
    Validate and load a PNG image in memory.

    Cover images are converted to RGB.

    Stego images must already be RGB.
    """

    validate_png_bytes(image_data)

    try:

        # First pass: verify image structure

        with Image.open(io.BytesIO(image_data), formats=["PNG"]) as image:

            if image.format != "PNG":
                raise ImageValidationError("Unsupported image format")

            validate_image_dimensions(image.width, image.height)

            if getattr(image, "n_frames", 1) != 1:
                raise ImageValidationError("Animated PNG images " "are not supported")

            if require_rgb and image.mode != "RGB":
                raise ImageValidationError("Stego image must use RGB mode")

            image.verify()

        # Second pass: decode image pixels

        with Image.open(io.BytesIO(image_data), formats=["PNG"]) as image:

            image.load()

            if image.mode in {"RGBA", "LA"} or "transparency" in image.info:

                # Flatten transparent cover images
                # against a white background

                rgba = image.convert("RGBA")

                background = Image.new("RGBA", rgba.size, (255, 255, 255, 255))

                rgb_image = Image.alpha_composite(background, rgba).convert("RGB")

            else:
                rgb_image = image.convert("RGB")

            # Remove unnecessary original metadata

            rgb_image.info.clear()

            return rgb_image

    except ImageValidationError:
        raise

    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        ValueError,
        SyntaxError,
    ) as error:

        raise ImageValidationError("Invalid or corrupted PNG image") from error
