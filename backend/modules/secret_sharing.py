"""
Visual Cryptography — Shamir's Secret Sharing
===============================================
Shamir's (k, n) secret sharing splits a secret S into n shares such that
any k shares can reconstruct S, but k-1 shares reveal NOTHING.

Mathematical foundation (Polynomial Secret Sharing over GF(p)):
  1. Choose a prime p larger than the secret.
  2. Pick a random polynomial of degree k-1:
       f(x) = S + a1*x + a2*x² + ... + a(k-1)*x^(k-1)  (mod p)
  3. Give share i = (i, f(i)) to participant i.
  4. Reconstruct using Lagrange interpolation:
       S = f(0) = Σ yi * Π (0 - xj)/(xi - xj)  (mod p)

For the visual demo we also split a "pixel secret" — a short pixel array
so the frontend can visualise share images as noise that reconstructs the secret.
"""

import random
import functools

# A safe prime large enough for byte-level secrets
PRIME = 257  # > 255, prime; works for single-byte shares


# ── Core Arithmetic ──────────────────────────────────────────────────────────

def _mod_inverse(a: int, p: int) -> int:
    """Extended Euclidean algorithm to find a^-1 mod p."""
    def _egcd(a, b):
        if a == 0:
            return b, 0, 1
        g, x, y = _egcd(b % a, a)
        return g, y - (b // a) * x, x
    _, x, _ = _egcd(a % p, p)
    return x % p


def _eval_poly(coeffs: list, x: int, p: int) -> int:
    """Evaluate polynomial with given coefficients at x (mod p)."""
    result = 0
    for coeff in reversed(coeffs):
        result = (result * x + coeff) % p
    return result


def _lagrange_interpolate(shares: list, p: int) -> int:
    """Lagrange interpolation to find f(0) given shares [(x, y), ...]."""
    xs = [s[0] for s in shares]
    ys = [s[1] for s in shares]
    total = 0
    for i in range(len(xs)):
        num = functools.reduce(lambda a, b: a * b, [(-xs[j]) for j in range(len(xs)) if j != i], 1)
        den = functools.reduce(lambda a, b: a * b, [(xs[i] - xs[j]) for j in range(len(xs)) if j != i], 1)
        lagrange = (ys[i] * num * _mod_inverse(den, p)) % p
        total = (total + lagrange) % p
    return total


# ── Per-Byte Secret Sharing ───────────────────────────────────────────────────

def _split_byte(secret_byte: int, k: int, n: int) -> list:
    """Split a single byte value into n shares with threshold k."""
    # Random polynomial of degree k-1 with f(0) = secret_byte
    coeffs = [secret_byte] + [random.randint(0, PRIME - 1) for _ in range(k - 1)]
    return [(x, _eval_poly(coeffs, x, PRIME)) for x in range(1, n + 1)]


def _reconstruct_byte(shares: list) -> int:
    """Reconstruct a byte from k shares."""
    val = _lagrange_interpolate(shares, PRIME)
    return val % 256  # clamp to byte range


# ── Public API ───────────────────────────────────────────────────────────────

def split_secret(secret: str, k: int = 3, n: int = 5) -> dict:
    """
    Split a text secret into n shares with threshold k.

    Returns:
      - shares: list of n share-strings (each is a hex-encoded list of (x, y) pairs)
      - threshold: k
      - total: n
      - visual_demo: pixel-level split of a 16x1 "image" for UI visualisation
    """
    if k < 2 or n < k or n > 10:
        raise ValueError("Require 2 ≤ k ≤ n ≤ 10")
    if len(secret) > 200:
        raise ValueError("Secret too long (max 200 chars)")

    secret_bytes = secret.encode('utf-8')

    # Split every byte
    all_shares = [_split_byte(b, k, n) for b in secret_bytes]
    # Transpose: all_shares[byte_idx][share_idx] → shares[share_idx] = list of (x,y) per byte
    # all_shares is (len_secret × n)

    # Build share strings: share i = list of (x_i, y_i) for each byte
    shares_out = []
    for i in range(n):
        share_pairs = [(all_shares[b][i][0], all_shares[b][i][1]) for b in range(len(secret_bytes))]
        shares_out.append({
            "id": i + 1,
            "data": share_pairs,
            "hex": bytes([p[1] % 256 for p in share_pairs]).hex()
        })

    # Visual demo: 32-pixel "image" representing the secret as pixel values
    # We use the first 32 bytes (padded) as a simple pixel grid
    pixel_bytes = list(secret_bytes[:32]) + [0] * max(0, 32 - len(secret_bytes))
    pixel_shares = [_split_byte(px, k, n) for px in pixel_bytes]
    visual_shares = []
    for i in range(n):
        pixels = [pixel_shares[px_i][i][1] % 256 for px_i in range(32)]
        visual_shares.append({"id": i + 1, "pixels": pixels})

    return {
        "shares": shares_out,
        "threshold": k,
        "total": n,
        "secret_length": len(secret_bytes),
        "visual_shares": visual_shares,
        "visual_original": pixel_bytes,
    }


def reconstruct_secret(shares_data: list, secret_length: int) -> dict:
    """
    Reconstruct secret from a list of shares.

    shares_data: list of share objects (id + data), at least k of them
    secret_length: number of bytes in the original secret
    """
    if len(shares_data) < 2:
        raise ValueError("Need at least 2 shares to reconstruct")

    result_bytes = []
    for byte_idx in range(secret_length):
        share_points = [(s["data"][byte_idx][0], s["data"][byte_idx][1]) for s in shares_data]
        val = _reconstruct_byte(share_points)
        result_bytes.append(val)

    return {
        "secret": bytes(result_bytes).decode('utf-8', errors='replace'),
        "shares_used": len(shares_data),
        "success": True,
    }


def demo_insufficient_shares(secret: str, k: int = 3, n: int = 5) -> dict:
    """
    Demonstrates that k-1 shares reveal NOTHING meaningful.
    Returns reconstructed bytes from only k-1 shares (will be garbage).
    """
    split = split_secret(secret, k, n)
    full_shares = split["shares"]

    # Use only k-1 shares → should produce garbage
    insufficient = full_shares[: k - 1]
    secret_len = split["secret_length"]

    # Attempt reconstruction with k-1 shares (Lagrange will give wrong answer)
    try:
        failed = reconstruct_secret(insufficient, secret_len)
        failed_text = failed["secret"]
    except Exception:
        failed_text = "(reconstruction error — not enough shares)"

    # Correct reconstruction with k shares
    correct = reconstruct_secret(full_shares[:k], secret_len)

    return {
        "original": secret,
        "k": k,
        "n": n,
        "shares_used_insufficient": k - 1,
        "result_insufficient": failed_text,
        "shares_used_correct": k,
        "result_correct": correct["secret"],
        "split": split,
    }
