import hashlib
import json
import base64
import os
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes
from Crypto.Util.Padding import pad

PBKDF2_ITERATIONS = 310_000  # NIST recommended minimum for SHA-256


def pack_cvault(file_content: bytes, filename: str, unlock_timestamp: int, password: str, close_timestamp: int | None = None):
    """
    Encrypts the PDF using AES-256-CBC with a PBKDF2-derived key.
    Returns a portable .cvault dictionary. The raw AES key is NEVER stored.
    Optional close_timestamp: if set, the vault cannot be opened after this time.
    """
    # 1. Calculate SHA-256 of original file for integrity verification
    original_hash = hashlib.sha256(file_content).hexdigest()

    # 2. Generate random salt and IV
    salt = get_random_bytes(32)
    iv = get_random_bytes(16)

    # 3. Derive AES-256 key from password using PBKDF2-HMAC-SHA256
    key = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt,
        PBKDF2_ITERATIONS,
        dklen=32  # 256-bit AES key
    )

    # 4. Encrypt with AES-256-CBC
    cipher = AES.new(key, AES.MODE_CBC, iv)
    ciphertext = cipher.encrypt(pad(file_content, AES.block_size))

    # 5. Base64-encode for portable JSON transport
    payload_b64 = base64.b64encode(ciphertext).decode('utf-8')

    # 6. Construct portable package (NO raw key included)
    cvault = {
        "header": "CVAULT_V1",
        "metadata": {
            "filename": filename,
            "unlock_timestamp": unlock_timestamp,
            "close_timestamp": close_timestamp,  # None means no expiry
            "original_sha256": original_hash,
            "pbkdf2_salt": salt.hex(),
            "pbkdf2_iterations": PBKDF2_ITERATIONS,
            "aes_key_bits": 256,
            "aes_mode": "CBC",
            "aes_iv": iv.hex()
        },
        "payload": payload_b64
    }

    return cvault

