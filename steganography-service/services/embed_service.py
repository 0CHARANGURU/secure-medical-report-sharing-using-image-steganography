from dataclasses import dataclass

from core.payload import pack_report

from core.encryption import encrypt_data, build_report_aad

from core.steganography import embed_payload

from utils.capacity_checker import ensure_capacity

from utils.image_validator import load_png_image

from utils.integrity import generate_checksum_hex

from utils.file_validator import get_mime_type

from utils.key_manager import get_current_key_version


@dataclass(frozen=True)
class EmbedResult:

    report_id: str

    patient_id: str

    original_filename: str

    mime_type: str

    original_size: int

    original_checksum: str

    encrypted_size: int

    stego_filename: str

    stego_image: bytes

    stego_size: int

    image_width: int

    image_height: int

    key_version: str

    capacity: dict


def embed_medical_report(
    *,
    report_id: str,
    patient_id: str,
    filename: str,
    report_data: bytes,
    cover_image_data: bytes
) -> EmbedResult:
    """
    Encrypt a medical report and embed
    it into a PNG cover image.
    """

    # Step 1: Construct report-bound AAD

    associated_data = build_report_aad(report_id=report_id, patient_id=patient_id)

    # Step 2: Validate and package original report

    packaged_report = pack_report(filename, report_data)

    # Step 3: Encrypt the packaged report

    encrypted_payload = encrypt_data(packaged_report, associated_data=associated_data)

    # Step 4: Retrieve image dimensions

    with load_png_image(cover_image_data) as cover_image:

        width, height = cover_image.size

    # Step 5: Verify embedding capacity

    capacity = ensure_capacity(width, height, len(encrypted_payload))

    # Step 6: Embed encrypted payload

    stego_image = embed_payload(cover_image_data, encrypted_payload)

    # Step 7: Generate original report checksum

    checksum = generate_checksum_hex(report_data)

    # Step 8: Return PNG bytes and metadata

    return EmbedResult(
        report_id=report_id,
        patient_id=patient_id,
        original_filename=filename,
        mime_type=get_mime_type(filename),
        original_size=len(report_data),
        original_checksum=checksum,
        encrypted_size=len(encrypted_payload),
        stego_filename="stego-report.png",
        stego_image=stego_image,
        stego_size=len(stego_image),
        image_width=width,
        image_height=height,
        key_version=get_current_key_version(),
        capacity=capacity,
    )
