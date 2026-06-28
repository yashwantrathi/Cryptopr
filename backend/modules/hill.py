import numpy as np
from sympy import Matrix

def mod_inverse_matrix(matrix, mod):
    """Compute the modular inverse of a matrix mod `mod` using sympy."""
    try:
        M = Matrix(matrix)
        M_inv = M.inv_mod(mod)
        # Convert sympy Integer matrix to a plain Python int numpy array
        result = np.array([[int(M_inv[r, c]) for c in range(M_inv.cols)]
                           for r in range(M_inv.rows)], dtype=np.int64)
        # Ensure all values are in [0, mod-1]
        return result % mod
    except Exception:
        return None

def hill_encrypt(text, key_matrix):
    """Encrypt text using the Hill cipher with the given key matrix."""
    key_matrix = np.array(key_matrix, dtype=np.int64)
    text = text.upper().replace(" ", "")
    text = "".join([c for c in text if c.isalpha()])

    n = len(key_matrix)
    # Pad text with 'X'
    while len(text) % n != 0:
        text += "X"

    result = ""
    for i in range(0, len(text), n):
        block = np.array([ord(c) - 65 for c in text[i:i+n]], dtype=np.int64)
        enc_block = (key_matrix @ block) % 26
        result += "".join([chr(int(c) + 65) for c in enc_block])

    return result

def hill_decrypt(text, key_matrix):
    """Decrypt text using the Hill cipher with the given key matrix."""
    key_matrix = np.array(key_matrix, dtype=np.int64)
    key_inv = mod_inverse_matrix(key_matrix.tolist(), 26)
    if key_inv is None:
        return None
    return hill_encrypt(text, key_inv)

def hill_known_plaintext_attack(plaintext, ciphertext, n):
    """
    Recover the n×n Hill cipher key matrix given known plaintext-ciphertext pairs.

    Convention: C = K × P  (column-vector form, both sides n×n matrices of stacked pairs)
    Recovery:   K = C × P⁻¹  (mod 26)
    """
    pt = [ord(c) - 65 for c in plaintext.upper() if c.isalpha()]
    ct = [ord(c) - 65 for c in ciphertext.upper() if c.isalpha()]

    if len(pt) < n * n or len(ct) < n * n:
        return {
            "error": (
                f"Need at least {n*n} alphabetic characters in both plaintext and ciphertext "
                f"for a {n}×{n} Hill attack. Got {len(pt)} / {len(ct)}."
            )
        }

    # Build n×n matrices where each *column* is one plaintext/ciphertext block
    # pt[:n*n] → reshape (n, n) gives rows of blocks; transposing gives columns of blocks
    P = np.array(pt[:n * n], dtype=np.int64).reshape((n, n)).T
    C = np.array(ct[:n * n], dtype=np.int64).reshape((n, n)).T

    # Verify P mod 26 is invertible
    P_inv = mod_inverse_matrix(P.tolist(), 26)
    if P_inv is None:
        return {
            "error": (
                "The plaintext matrix is not invertible modulo 26 — its determinant shares "
                "a factor with 26. Please try different known plaintext letters."
            )
        }

    # K = C × P⁻¹ (mod 26) — use integer arithmetic to avoid float precision loss
    K = (C @ P_inv) % 26

    # Sanity-check: re-encrypt the plaintext and compare to ciphertext
    pt_check = "".join([chr(v + 65) for v in pt[:n * n]])
    ct_check_expected = "".join([chr(v + 65) for v in ct[:n * n]])
    ct_check_got = hill_encrypt(pt_check, K.tolist())
    verified = ct_check_got[:n * n] == ct_check_expected[:n * n]

    try:
        from utils.ai_confidence_engine import evaluate_candidates
        candidates = [{"plaintext": f"Key Matrix: {K.tolist()}", "local_score": 100}]
        ai_result = evaluate_candidates(candidates, "Hill Matrix (Known Plaintext)")
        ai_reasoning = ai_result.get('ai_reasoning', '') if ai_result else ''
    except Exception:
        ai_reasoning = ''

    return {
        "key_matrix": K.tolist(),
        "P_matrix": P.tolist(),
        "C_matrix": C.tolist(),
        "P_inv_matrix": P_inv.tolist(),
        "verified": verified,
        "ai_reasoning": ai_reasoning
    }
