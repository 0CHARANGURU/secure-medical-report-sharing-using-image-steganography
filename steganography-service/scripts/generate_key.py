
import base64
import secrets


def generate_aes_key() -> str:
    key = secrets.token_bytes(32)

    return base64.b64encode(key).decode("ascii")


def generate_internal_secret() -> str:
    return secrets.token_urlsafe(48)


def main():
    print("\nGenerated Security Configuration\n")

    print(
        f"STEGO_KEY_B64={generate_aes_key()}"
    )

    print("STEGO_KEY_VERSION=v1")

    print(
        f"INTERNAL_API_SECRET={generate_internal_secret()}"
    )

    print("\nKeep these values private.")
    print("Do not commit them to Git.")
    print("Do not overwrite an existing encryption key blindly.\n")


if __name__ == "__main__":
    main()
