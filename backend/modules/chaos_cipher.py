"""
Chaos Theory Cipher — Lorenz Attractor Based Stream Cipher
=============================================================
The Lorenz system is a set of ODEs exhibiting chaotic behaviour:
    dx/dt = σ(y - x)
    dy/dt = x(ρ - z) - y
    dz/dt = xy - βz

Two parties sharing the same (σ, ρ, β, x0, y0, z0) can generate an
identical pseudo-random keystream. Tiny differences in parameters
produce completely different sequences — the butterfly effect in action.

This module:
  1. Integrates the Lorenz ODEs using RK4 to produce an orbit.
  2. Quantises the x-axis values into bytes (0-255) as a keystream.
  3. XORs the plaintext bytes with the keystream → ciphertext.
  4. Returns orbit points so the frontend can animate the 3D attractor.
"""

import math


# ── Lorenz Integration (RK4) ──────────────────────────────────────────────────

def _lorenz_deriv(state, sigma, rho, beta):
    x, y, z = state
    dx = sigma * (y - x)
    dy = x * (rho - z) - y
    dz = x * y - beta * z
    return (dx, dy, dz)


def _rk4_step(state, dt, sigma, rho, beta):
    k1 = _lorenz_deriv(state, sigma, rho, beta)
    s2 = tuple(state[i] + 0.5 * dt * k1[i] for i in range(3))
    k2 = _lorenz_deriv(s2, sigma, rho, beta)
    s3 = tuple(state[i] + 0.5 * dt * k2[i] for i in range(3))
    k3 = _lorenz_deriv(s3, sigma, rho, beta)
    s4 = tuple(state[i] + dt * k3[i] for i in range(3))
    k4 = _lorenz_deriv(s4, sigma, rho, beta)
    new_state = tuple(
        state[i] + (dt / 6.0) * (k1[i] + 2*k2[i] + 2*k3[i] + k4[i])
        for i in range(3)
    )
    return new_state


def generate_lorenz_orbit(sigma=10.0, rho=28.0, beta=8/3,
                           x0=0.1, y0=0.0, z0=0.0,
                           dt=0.01, steps=5000):
    """
    Integrates the Lorenz system and returns the orbit as a list of (x,y,z).
    First 1000 steps are discarded (transient / warm-up).
    """
    state = (x0, y0, z0)
    orbit = []
    for i in range(steps):
        state = _rk4_step(state, dt, sigma, rho, beta)
        if i >= 1000:  # skip transient
            orbit.append({"x": round(state[0], 4),
                           "y": round(state[1], 4),
                           "z": round(state[2], 4)})
    return orbit


# ── Keystream Generation ─────────────────────────────────────────────────────

def _generate_keystream(length, sigma, rho, beta, x0, y0, z0, dt=0.01):
    """
    Produces `length` keystream bytes from the Lorenz x-axis.
    The x-values (range roughly -25..25) are normalised to 0-255.
    """
    state = (x0, y0, z0)
    # warm-up 2000 steps to leave transient
    for _ in range(2000):
        state = _rk4_step(state, dt, sigma, rho, beta)

    keystream = []
    for _ in range(length):
        state = _rk4_step(state, dt, sigma, rho, beta)
        # Map x ∈ (-30, 30) → 0-255
        raw = (state[0] + 30) / 60.0  # 0..1
        raw = max(0.0, min(1.0, raw))
        keystream.append(int(raw * 255))
    return keystream


# ── Public API ───────────────────────────────────────────────────────────────

def chaos_encrypt(plaintext: str,
                  sigma: float = 10.0,
                  rho: float = 28.0,
                  beta: float = 2.667,
                  x0: float = 0.1,
                  y0: float = 0.0,
                  z0: float = 0.0) -> dict:
    """
    Encrypts plaintext using the Lorenz stream cipher.
    Returns ciphertext as a list of ints and hex string.
    """
    data = plaintext.encode('utf-8')
    ks = _generate_keystream(len(data), sigma, rho, beta, x0, y0, z0)
    cipher_bytes = [b ^ k for b, k in zip(data, ks)]

    orbit = generate_lorenz_orbit(sigma=sigma, rho=rho, beta=beta,
                                   x0=x0, y0=y0, z0=z0, steps=3000)

    return {
        "ciphertext_hex": bytes(cipher_bytes).hex(),
        "ciphertext_bytes": cipher_bytes,
        "keystream_sample": ks[:20],
        "params": {"sigma": sigma, "rho": rho, "beta": round(beta, 4),
                   "x0": x0, "y0": y0, "z0": z0},
        "orbit": orbit,
        "plaintext_length": len(data),
    }


def chaos_decrypt(ciphertext_hex: str,
                  sigma: float = 10.0,
                  rho: float = 28.0,
                  beta: float = 2.667,
                  x0: float = 0.1,
                  y0: float = 0.0,
                  z0: float = 0.0) -> dict:
    """
    Decrypts a Lorenz-XOR ciphertext given the same parameters.
    Because XOR is its own inverse, this is identical to encryption.
    """
    cipher_bytes = bytes.fromhex(ciphertext_hex)
    ks = _generate_keystream(len(cipher_bytes), sigma, rho, beta, x0, y0, z0)
    plain_bytes = bytes([b ^ k for b, k in zip(cipher_bytes, ks)])

    orbit = generate_lorenz_orbit(sigma=sigma, rho=rho, beta=beta,
                                   x0=x0, y0=y0, z0=z0, steps=3000)

    return {
        "plaintext": plain_bytes.decode('utf-8', errors='replace'),
        "params": {"sigma": sigma, "rho": rho, "beta": round(beta, 4),
                   "x0": x0, "y0": y0, "z0": z0},
        "orbit": orbit,
    }


def chaos_sensitivity_demo(plaintext: str,
                             sigma: float = 10.0,
                             rho: float = 28.0,
                             beta: float = 2.667,
                             x0: float = 0.1) -> dict:
    """
    Encrypts the same plaintext with TWO nearly-identical initial conditions
    (x0 vs x0 + 1e-10) and returns both orbits + ciphertexts.
    Demonstrates the butterfly effect: tiny change → totally different output.
    """
    result_a = chaos_encrypt(plaintext, sigma, rho, beta, x0, 0.0, 0.0)
    result_b = chaos_encrypt(plaintext, sigma, rho, beta, x0 + 1e-10, 0.0, 0.0)

    # How many bytes differ?
    bytes_a = bytes.fromhex(result_a["ciphertext_hex"])
    bytes_b = bytes.fromhex(result_b["ciphertext_hex"])
    diff_count = sum(1 for a, b in zip(bytes_a, bytes_b) if a != b)
    diff_pct = round((diff_count / max(len(bytes_a), 1)) * 100, 1)

    return {
        "original": {
            "x0": x0,
            "ciphertext_hex": result_a["ciphertext_hex"],
            "orbit": result_a["orbit"][:500],
        },
        "perturbed": {
            "x0": x0 + 1e-10,
            "ciphertext_hex": result_b["ciphertext_hex"],
            "orbit": result_b["orbit"][:500],
        },
        "diff_bytes": diff_count,
        "diff_pct": diff_pct,
        "plaintext_length": len(plaintext),
    }
