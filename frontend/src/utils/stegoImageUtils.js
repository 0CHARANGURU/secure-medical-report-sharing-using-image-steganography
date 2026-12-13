
// ==========================================
// PNG FILE SIGNATURE
// ==========================================

const PNG_SIGNATURE = new Uint8Array([
  0x89,
  0x50,
  0x4e,
  0x47,
  0x0d,
  0x0a,
  0x1a,
  0x0a,
]);

// ==========================================
// CALCULATE BROWSER SHA-256 HASH
// ==========================================

export const calculateBlobSHA256 = async (
  blob,
) => {
  if (!(blob instanceof Blob)) {
    throw new Error(
      "Invalid image for integrity verification",
    );
  }

  if (!globalThis.crypto?.subtle) {
    throw new Error(
      "Browser integrity verification requires HTTPS or localhost",
    );
  }

  const arrayBuffer =
    await blob.arrayBuffer();

  const hashBuffer =
    await globalThis.crypto.subtle.digest(
      "SHA-256",
      arrayBuffer,
    );

  return Array.from(
    new Uint8Array(hashBuffer),
  )
    .map((byte) =>
      byte.toString(16).padStart(2, "0"),
    )
    .join("");
};

// ==========================================
// VALIDATE STEGO IMAGE RESPONSE
// ==========================================

export const validateStegoImageBlob =
  async (
    response,
    expectedInfo = null,
  ) => {
    const blob = response?.data;

    const mimeType = String(
      response?.headers?.["content-type"] ||
        blob?.type ||
        "",
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    // 1. Validate binary response

    if (
      !(blob instanceof Blob) ||
      blob.size < PNG_SIGNATURE.length
    ) {
      throw new Error(
        "Invalid steganographic image received",
      );
    }

    // 2. Validate MIME type

    if (mimeType !== "image/png") {
      throw new Error(
        "Received file is not a PNG image",
      );
    }

    // 3. Validate PNG signature

    const signature = new Uint8Array(
      await blob
        .slice(0, PNG_SIGNATURE.length)
        .arrayBuffer(),
    );

    const validSignature =
      PNG_SIGNATURE.every(
        (byte, index) =>
          signature[index] === byte,
      );

    if (!validSignature) {
      throw new Error(
        "Invalid PNG file signature",
      );
    }

    // 4. Verify server integrity header

    const verified =
      response.headers[
        "x-integrity-verified"
      ];

    if (verified !== "true") {
      throw new Error(
        "Server image integrity could not be confirmed",
      );
    }

    // 5. Read server SHA-256 hash

    const expectedHash = String(
      response.headers["x-stego-sha256"] ||
        "",
    ).toLowerCase();

    if (
      !/^[a-f0-9]{64}$/.test(expectedHash)
    ) {
      throw new Error(
        "Steganographic image hash is missing or invalid",
      );
    }

    // 6. Compare with report metadata hash

    if (
      expectedInfo?.sha256 &&
      expectedInfo.sha256.toLowerCase() !==
        expectedHash
    ) {
      throw new Error(
        "Image hash does not match report metadata. Refresh and retry.",
      );
    }

    // 7. Verify expected image size

    if (
      expectedInfo?.fileSize &&
      Number(expectedInfo.fileSize) !==
        blob.size
    ) {
      throw new Error(
        "Steganographic image size does not match",
      );
    }

    // 8. Independently calculate SHA-256
    // using the actual received PNG bytes

    const actualHash =
      await calculateBlobSHA256(blob);

    if (actualHash !== expectedHash) {
      throw new Error(
        "Browser SHA-256 integrity verification failed",
      );
    }

    // 9. Return verified image

    return {
      blob: new Blob([blob], {
        type: "image/png",
      }),

      sha256: actualHash,

      fileSize: blob.size,

      serverVerified: true,

      browserVerified: true,

      verifiedAt: new Date().toISOString(),
    };
  };
