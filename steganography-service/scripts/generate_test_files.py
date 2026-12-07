
from pathlib import Path

from PIL import Image


TEST_DIR = Path("test_samples")

TEST_DIR.mkdir(
    exist_ok=True
)


# Generate PNG cover image

with Image.new(
    "RGB",

    (1920, 1080),

    (120, 180, 210)

) as image:

    image.save(
        TEST_DIR / "sample-cover.png",

        format="PNG"
    )


# Generate synthetic TXT medical report

report = (
    "MEDICAL REPORT\n"
    "--------------------------\n"
    "Patient: Test Patient\n"
    "Patient ID: PATIENT001\n"
    "Report Type: Blood Test\n"
    "Haemoglobin: 14 g/dL\n"
    "Result: Normal\n"
    "For demonstration only.\n"
)


(
    TEST_DIR / "sample-report.txt"
).write_text(
    report,

    encoding="utf-8"
)


print("Test files created successfully.")

print(
    "Cover:",
    TEST_DIR / "sample-cover.png"
)

print(
    "Report:",
    TEST_DIR / "sample-report.txt"
)
