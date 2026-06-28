from modules.steganography import encode_lsb, decode_lsb
from PIL import Image
import io

# Create a small test image (200x200 white PNG)
img = Image.new('RGB', (200, 200), color=(255, 255, 255))
buf = io.BytesIO()
img.save(buf, format='PNG')
img_bytes = buf.getvalue()

# Test encode -> decode roundtrip
secret = 'Hello, this is a secret message!'
encoded = encode_lsb(img_bytes, secret)
decoded = decode_lsb(encoded)

assert decoded == secret, f'Mismatch! Got: {decoded}'
print(f'Roundtrip OK: "{decoded}"')

# Test that decoding original (unencoded) image fails properly
try:
    decode_lsb(img_bytes)
    print('ERROR: Should have raised ValueError')
except ValueError as e:
    print(f'Site-lock blocks unencoded image: OK ({str(e)[:70]}...)')
