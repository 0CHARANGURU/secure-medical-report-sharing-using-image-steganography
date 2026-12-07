from dataclasses import dataclass

from core.encryption import decrypt_data, build_report_aad

from core.payload import unpack_report

from core.steganography import extract_payload


@dataclass(frozen=True)
class ExtractResult:

    report_id: str

    patient_id: str

    filename: str

    mime_type: str

    file_data: bytes

    file_size: int

    checksum: str


def extract_medical_report(
    *, report_id: str, patient_id: str, stego_image_data: bytes
) -> ExtractResult:
    """
    Extract and decrypt an original
    medical report from a stego PNG.
    """

    # Step 1: Reconstruct report-bound AAD

    associated_data = build_report_aad(report_id=report_id, patient_id=patient_id)

    # Step 2: Extract encrypted binary payload

    encrypted_payload = extract_payload(stego_image_data)

    # Step 3: Authenticate and decrypt

    decrypted_payload = decrypt_data(encrypted_payload, associated_data=associated_data)

    # Step 4: Unpack and verify original report

    report = unpack_report(decrypted_payload)

    # Step 5: Return original report

    return ExtractResult(
        report_id=report_id,
        patient_id=patient_id,
        filename=report.filename,
        mime_type=report.mime_type,
        file_data=report.file_data,
        file_size=report.file_size,
        checksum=report.checksum,
    )
