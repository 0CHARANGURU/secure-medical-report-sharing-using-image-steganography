import {
  createHash,
  timingSafeEqual,
} from "node:crypto";

// Generate SHA-256 hash

export const generateFileHash = (buffer) => {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError(
      "File hash input must be a Buffer"
    );
  }

  return createHash("sha256")
    .update(buffer)
    .digest("hex");
};

// Validate hash format

export const isValidFileHash = (hash) => {
  return (
    typeof hash === "string" &&
    /^[a-f0-9]{64}$/i.test(hash)
  );
};

// Verify file integrity

export const verifyFileHash = (
  buffer,
  expectedHash
) => {
  if (!isValidFileHash(expectedHash)) {
    return false;
  }

  const actualHash = generateFileHash(buffer);

  return timingSafeEqual(
    Buffer.from(actualHash, "hex"),

    Buffer.from(expectedHash, "hex")
  );
};

export default generateFileHash;