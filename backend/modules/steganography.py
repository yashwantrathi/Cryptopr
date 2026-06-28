import io
import os
import base64
from PIL import Image
from cryptography.fernet import Fernet

# ─────────────────────────────────────────────────────────────────────────────
# Site-lock encryption key.
# This 32-byte URL-safe base64 key is unique to this deployment.
# Only images encoded through this site can ever be decrypted/decoded.
# Other LSB tools will extract only encrypted binary garbage.
#
# To regenerate a key (will break all previously encoded images):
#   from cryptography.fernet import Fernet; print(Fernet.generate_key())
# ─────────────────────────────────────────────────────────────────────────────
SITE_SECRET_KEY = b'CBRK_SiteLock_v1_AES_Key_Secure!='[:32]

# Derive a valid Fernet key from our site secret (must be 32 URL-safe base64 bytes)
_FERNET_KEY = base64.urlsafe_b64encode(SITE_SECRET_KEY)
_FERNET = Fernet(_FERNET_KEY)

# Signature embedded inside the encrypted payload to verify decryption succeeded
SITE_SIGNATURE = "CBRK::V1::"

# Byte marker appended after the ciphertext to signal end of payload
_END_MARKER = bytes([0x00, 0xDE, 0xAD, 0xFF, 0xCB, 0x00])


def _encrypt_payload(message: str) -> bytes:
    """Encrypt the message with AES (Fernet). Returns raw ciphertext bytes."""
    plaintext = (SITE_SIGNATURE + message).encode("utf-8")
    return _FERNET.encrypt(plaintext)


def _decrypt_payload(ciphertext: bytes) -> str:
    """
    Decrypt ciphertext with AES (Fernet).
    Raises ValueError if decryption fails (wrong key / corrupted data).
    Raises ValueError if SITE_SIGNATURE is missing after decryption.
    """
    try:
        plaintext = _FERNET.decrypt(ciphertext).decode("utf-8")
    except Exception:
        raise ValueError(
            "Decryption failed. This image was NOT encoded through CryptoBreak. "
            "Only images encoded on this site can be decoded here."
        )
    if not plaintext.startswith(SITE_SIGNATURE):
        raise ValueError(
            "Site-lock verification failed. The decoded payload does not carry "
            "a valid CryptoBreak signature."
        )
    return plaintext[len(SITE_SIGNATURE):]


def _bytes_to_bits(data: bytes) -> str:
    """Convert bytes to a string of binary digits."""
    return ''.join(format(byte, '08b') for byte in data)


def _bits_to_bytes(bits: str) -> bytes:
    """Convert a string of binary digits back to bytes."""
    result = []
    for i in range(0, len(bits), 8):
        byte_str = bits[i:i+8]
        if len(byte_str) == 8:
            result.append(int(byte_str, 2))
    return bytes(result)


def encode_lsb(image_bytes: bytes, secret_text: str) -> bytes:
    """
    Hides secret_text in the least significant bits of the image.
    The payload is AES-encrypted before embedding — other LSB tools see
    only random-looking binary garbage and cannot read the message.
    Returns the modified image as PNG bytes (lossless format is required).
    """
    image = Image.open(io.BytesIO(image_bytes))
    if image.mode != 'RGB':
        image = image.convert('RGB')

    # Encrypt the message → binary ciphertext
    ciphertext = _encrypt_payload(secret_text)

    # Format: 4-byte big-endian length prefix + ciphertext + end marker
    length_prefix = len(ciphertext).to_bytes(4, 'big')
    payload = length_prefix + ciphertext + _END_MARKER

    # Convert payload bytes to bits
    bits = _bytes_to_bits(payload)

    pixels = image.load()
    width, height = image.size

    max_bits = width * height * 3
    if len(bits) > max_bits:
        raise ValueError(
            f"Image is too small. Can hold {max_bits // 8} bytes, "
            f"but encrypted payload needs {len(bits) // 8} bytes. "
            f"Use a larger image."
        )

    bit_idx = 0
    for y in range(height):
        for x in range(width):
            if bit_idx >= len(bits):
                break

            r, g, b = pixels[x, y]

            if bit_idx < len(bits):
                r = (r & ~1) | int(bits[bit_idx])
                bit_idx += 1
            if bit_idx < len(bits):
                g = (g & ~1) | int(bits[bit_idx])
                bit_idx += 1
            if bit_idx < len(bits):
                b = (b & ~1) | int(bits[bit_idx])
                bit_idx += 1

            pixels[x, y] = (r, g, b)

        if bit_idx >= len(bits):
            break

    out_io = io.BytesIO()
    image.save(out_io, format='PNG')
    return out_io.getvalue()


def decode_lsb(image_bytes: bytes) -> str:
    """
    Extracts and decrypts the hidden text from the least significant bits.
    Raises ValueError if:
      - No valid payload found (image not encoded here)
      - Decryption fails (encoded elsewhere / wrong key)
      - Signature mismatch after decryption
    """
    image = Image.open(io.BytesIO(image_bytes))
    if image.mode != 'RGB':
        image = image.convert('RGB')

    pixels = image.load()
    width, height = image.size

    # Extract all LSBs
    bits = []
    for y in range(height):
        for x in range(width):
            r, g, b = pixels[x, y]
            bits.extend([str(r & 1), str(g & 1), str(b & 1)])

    all_bytes = _bits_to_bytes(''.join(bits))

    # Need at least 4 bytes to read the length prefix
    if len(all_bytes) < 4:
        raise ValueError("Image too small — no hidden message detected.")

    # Read length prefix (first 4 bytes)
    payload_length = int.from_bytes(all_bytes[:4], 'big')

    # Sanity check: payload length must be reasonable
    max_possible = len(all_bytes) - 4
    if payload_length <= 0 or payload_length > max_possible:
        raise ValueError(
            "No hidden message detected. This image was not encoded through CryptoBreak."
        )

    # Extract ciphertext
    ciphertext = all_bytes[4:4 + payload_length]

    # Decrypt and verify
    return _decrypt_payload(ciphertext)
