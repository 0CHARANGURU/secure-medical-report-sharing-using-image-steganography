
import hashlib
import streamlit as st

from stego_extractor import (
    extract_encrypted_payload,
    ExtractionError
)


# ------------------------------------------
# Streamlit configuration
# ------------------------------------------

st.set_page_config(
    page_title="Secure Payload Extractor",
    page_icon="🔐",
    layout="centered"
)


# ------------------------------------------
# Styling
# ------------------------------------------

st.markdown(
    """
    <style>
    .main {
        background-color: #f5f7fb;
    }

    .block-container {
        max-width: 850px;
        padding-top: 2rem;
    }

    .security-card {
        background-color: white;
        padding: 20px;
        border-radius: 12px;
        border: 1px solid #dce3ed;
        margin-bottom: 15px;
    }

    .security-title {
        color: #14532d;
        font-size: 18px;
        font-weight: 700;
    }

    .small-text {
        color: #475569;
        font-size: 14px;
    }
    </style>
    """,
    unsafe_allow_html=True
)


# ------------------------------------------
# Header
# ------------------------------------------

st.title("🔐 Secure Payload Extractor")

st.write(
    "Extract hidden payload data from a Phase 6 "
    "RGB LSB steganography PNG image."
)

st.markdown(
    """
    <div class="security-card">
        <div class="security-title">
            Security Protection Enabled
        </div>
        <p class="small-text">
            This application extracts the hidden payload only.
            It does not decrypt, unpack, preview or display
            the original medical report.
        </p>
    </div>
    """,
    unsafe_allow_html=True
)


# ------------------------------------------
# File upload
# ------------------------------------------

st.subheader("1. Upload Steganography Image")

uploaded_image = st.file_uploader(
    "Choose a stego PNG image",
    type=["png"],
    accept_multiple_files=False
)


# ------------------------------------------
# Extraction
# ------------------------------------------

if uploaded_image is not None:

    image_bytes = uploaded_image.getvalue()

    upload_fingerprint = hashlib.sha256(
        image_bytes
    ).hexdigest()

    if st.session_state.get("upload_fingerprint") != upload_fingerprint:
        st.session_state.pop("payload", None)
        st.session_state.pop("payload_hash", None)

    st.session_state["upload_fingerprint"] = upload_fingerprint

    st.success(
        f"Image received: {uploaded_image.name}"
    )

    st.caption(
        f"Uploaded image size: {len(image_bytes):,} bytes"
    )

    st.divider()

    st.subheader("2. Extract Payload")

    st.info(
        "The hidden payload will be extracted without "
        "performing any PDF decryption."
    )

    extract_button = st.button(
        "Extract Payload",
        type="primary",
        use_container_width=True
    )

    if extract_button:

        try:
            with st.spinner("Extracting payload..."):

                payload = extract_encrypted_payload(
                    image_bytes
                )

                payload_hash = hashlib.sha256(
                    payload
                ).hexdigest()

            st.session_state["payload"] = payload
            st.session_state["payload_hash"] = payload_hash

            st.success("Payload extracted successfully.")

        except ExtractionError as error:

            st.session_state.pop("payload", None)
            st.session_state.pop("payload_hash", None)

            st.error(str(error))

        except Exception:

            st.session_state.pop("payload", None)
            st.session_state.pop("payload_hash", None)

            st.error(
                "Extraction failed. Check the PNG file and try again."
            )


# ------------------------------------------
# Results
# ------------------------------------------

if "payload" in st.session_state:

    payload = st.session_state["payload"]
    payload_hash = st.session_state["payload_hash"]

    st.divider()

    st.subheader("3. Extraction Result")

    st.success("Payload extracted successfully.")

    col1, col2 = st.columns(2)

    with col1:
        st.metric(
            "Payload size",
            f"{len(payload):,} bytes"
        )

    with col2:
        st.metric(
            "Payload size",
            f"{len(payload) / 1024:.2f} KB"
        )

    st.markdown("**Payload SHA-256 checksum**")

    st.code(
        payload_hash,
        language="text"
    )

    st.caption(
        "Checksum of the extracted payload."
    )

    st.divider()

    st.subheader("4. Download Payload")

    st.download_button(
        label="⬇ Download Payload (.enc)",
        data=payload,
        file_name="extracted_payload.enc",
        mime="application/octet-stream",
        use_container_width=True
    )

    # st.markdown(
    #     """
    #     <div class="security-card">
    #         <div class="security-title">
    #             PDF Decryption: Not Performed
    #         </div>
    #         <p class="small-text">
    #             Only the extracted payload is available for download.
    #             The original medical report is never decrypted
    #             or displayed by this application.
    #         </p>
    #     </div>
    #     """,
    #     unsafe_allow_html=True
    # )


# ------------------------------------------
# Footer
# ------------------------------------------

st.divider()

st.caption(
    "Secure Medical Report Sharing | "
    "Standalone LSB Payload Extraction"
)
