import math
from Crypto.PublicKey import RSA
from Crypto.Util.number import getPrime, inverse


def generate_weak_rsa(bits=64):
    """Generates an intentionally weak RSA keypair."""
    p = getPrime(bits // 2)
    q = getPrime(bits // 2)

    # Ensure p is always the smaller prime to prevent swapping display
    if p > q:
        p, q = q, p

    n = p * q
    e = 65537
    phi = (p - 1) * (q - 1)
    d = inverse(e, phi)

    return {
        "p": str(p),
        "q": str(q),
        "n": str(n),
        "e": str(e),
        "d": str(d),
        "public_key": {"e": str(e), "n": str(n)},
        "private_key": {"d": str(d), "n": str(n)}
    }


def pollards_rho(n):
    """Pollard's rho factorization — returns a non-trivial factor of n or None."""
    if n % 2 == 0:
        return 2

    def gcd(a, b):
        while b:
            a, b = b, a % b
        return a

    # Try several starting values for robustness
    for x0 in [2, 3, 5, 7, 11]:
        x = x0
        y = x0
        d = 1
        c = 1

        # Try several polynomial constants c
        for c in [1, 2, 3, 5, 7]:
            x = x0
            y = x0
            d = 1
            f = lambda val: (val * val + c) % n

            iters = 0
            max_iters = 2_000_000

            while d == 1 and iters < max_iters:
                x = f(x)
                y = f(f(y))
                d = gcd(abs(x - y), n)
                iters += 1

            if 1 < d < n:
                return d

    return None


def factorize_n(n):
    """
    Factorize n into (p, q) with p ≤ q.
    Uses Pollard's rho first, then falls back to trial division.
    Returns (None, None) on failure.
    """
    if n < 4:
        return None, None
    if n % 2 == 0:
        return 2, n // 2

    # Try small primes first (very fast)
    small_primes = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47,
                    53, 59, 61, 67, 71, 73, 79, 83, 89, 97]
    for p in small_primes:
        if n % p == 0:
            return p, n // p

    # Pollard's rho for larger numbers
    d = pollards_rho(n)
    if d and d != n:
        f1, f2 = d, n // d
        return min(f1, f2), max(f1, f2)

    # Fallback: trial division up to a reasonable limit
    limit = min(int(math.isqrt(n)) + 1, 10_000_000)
    i = 3
    while i < limit:
        if n % i == 0:
            return i, n // i
        i += 2

    return None, None


def simulate_rsa_attack(n, e):
    """Given public key (n, e), recover private key (d) by factoring n."""
    import time
    start = time.time()

    p, q = factorize_n(n)

    end = time.time()
    time_taken = end - start

    if p and q:
        phi = (p - 1) * (q - 1)
        try:
            d = inverse(e, phi)
        except (ValueError, ZeroDivisionError):
            return {
                "success": False,
                "error": "Math Error: e and φ(n) are not coprime. Is this a valid RSA key?",
                "time_taken": round(time_taken, 4)
            }

        # Verify: e*d ≡ 1 (mod φ(n))
        if (e * d) % phi != 1:
            return {
                "success": False,
                "error": "Verification failed: recovered d does not satisfy e·d ≡ 1 (mod φ(n)).",
                "time_taken": round(time_taken, 4)
            }

        bits_approx = n.bit_length() if isinstance(n, int) else int(n).bit_length()

        return {
            "success": True,
            "p": str(p),
            "q": str(q),
            "d": str(d),
            "time_taken": round(time_taken, 4),
            "complexity": f"O(n^(1/4)) via Pollard's rho — {bits_approx}-bit modulus"
        }

    return {
        "success": False,
        "error": "Failed to factorize — n might be too large for the current implementation.",
        "time_taken": round(time_taken, 4)
    }
