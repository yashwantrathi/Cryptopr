import hashlib
import json
import base64
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes
from Crypto.Util.Padding import pad
from Crypto.Util.Padding import unpad

PBKDF2_ITERATIONS = 310_000

def pack_cvault(file_content: bytes, filename: str, unlock_timestamp: int, password: str):
    original_hash = hashlib.sha256(file_content).hexdigest()
    salt = get_random_bytes(32)
    iv = get_random_bytes(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, PBKDF2_ITERATIONS, dklen=32)
    cipher = AES.new(key, AES.MODE_CBC, iv)
    ciphertext = cipher.encrypt(pad(file_content, AES.block_size))
    return {
        'header': 'CVAULT_V1',
        'metadata': {
            'filename': filename,
            'unlock_timestamp': unlock_timestamp,
            'original_sha256': original_hash,
            'pbkdf2_salt': salt.hex(),
            'pbkdf2_iterations': PBKDF2_ITERATIONS,
            'aes_key_bits': 256,
            'aes_mode': 'CBC',
            'aes_iv': iv.hex()
        },
        'payload': base64.b64encode(ciphertext).decode('utf-8')
    }

content = b'This is a test PDF content.'
password = 'yash@26'
package = pack_cvault(content, '6thsem.pdf', 0, password)
print('package created')
print('sha256 original:', package['metadata']['original_sha256'])

# Write package to file
with open('sample_cvault_test.json', 'w', encoding='utf-8') as f:
    json.dump(package, f)

# Decrypt using CryptoJS-compatible approach via Python to verify key/cipher usage
salt = bytes.fromhex(package['metadata']['pbkdf2_salt'])
iv = bytes.fromhex(package['metadata']['aes_iv'])
key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, PBKDF2_ITERATIONS, dklen=32)
cipher = AES.new(key, AES.MODE_CBC, iv)
plaintext = unpad(cipher.decrypt(base64.b64decode(package['payload'])), AES.block_size)
print('decrypted ok:', plaintext)
print('hash check:', hashlib.sha256(plaintext).hexdigest() == package['metadata']['original_sha256'])
