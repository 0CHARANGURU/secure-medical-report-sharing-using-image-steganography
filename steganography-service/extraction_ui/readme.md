
# Secure Medical Report Extraction UI

This is a separate Streamlit interface for extracting encrypted medical
reports from PNG steganographic images.

## Features

- Upload a steganographic PNG image.
- Enter Report ID and Patient ID.
- Call the existing extraction service.
- Recover and authenticate the encrypted payload.
- Verify the recovered report SHA-256 checksum.
- Download the original PDF or TXT document.

## Architecture

The UI imports the existing function:

services.extract_service.extract_medical_report

It does not implement a new encryption or LSB algorithm.

## Run

Create a separate virtual environment inside extraction_ui.

Install the main project's dependencies and the UI dependencies.

Run:

streamlit run app.py --server.port 8501

Open:

http://localhost:8501
