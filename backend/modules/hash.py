import hashlib
import itertools

def _hash(word, hash_type):
    word = word.strip()
    if hash_type == 'md5':
        return hashlib.md5(word.encode()).hexdigest()
    elif hash_type == 'sha1':
        return hashlib.sha1(word.encode()).hexdigest()
    elif hash_type == 'sha256':
        return hashlib.sha256(word.encode()).hexdigest()
    return None

# --- Rule-based mutation engine ---
LEET_MAP = str.maketrans({'a': '@', 'e': '3', 'i': '1', 'o': '0', 's': '$', 't': '7', 'l': '1'})
COMMON_SUFFIXES = [
    # Pure numbers
    '1', '12', '123', '1234', '12345', '0', '01', '007', '69', '99', '100',
    # Symbols
    '!', '!!', '!1', '!12', '!123', '#', '#1', '#123',
    # @-based (very common in real passwords)
    '@', '@1', '@12', '@123', '@1234', '@admin', '@pass',
    # Year suffixes
    '2020', '2021', '2022', '2023', '2024', '1234',
    # Mixed
    '123!', '1234!', '123#', '123@', '!@#', '@123',
    '123$', '$123', '_123', '_1', '_12',
]
COMMON_PREFIXES = ['!', '1', 'the', 'my', '123', '@', 'super', 'mr']

def generate_mutations(word):
    """Generate realistic password mutations from a base word."""
    mutations = set()
    w = word.lower()

    # Base variants
    mutations.add(w)
    mutations.add(w.upper())
    mutations.add(w.capitalize())

    # Leet speak
    leet = w.translate(LEET_MAP)
    mutations.add(leet)
    mutations.add(leet.capitalize())

    # Suffix mutations
    for suffix in COMMON_SUFFIXES:
        mutations.add(w + suffix)
        mutations.add(w.capitalize() + suffix)
        mutations.add(leet + suffix)
        mutations.add(leet.capitalize() + suffix)

    # Prefix mutations
    for prefix in COMMON_PREFIXES:
        mutations.add(prefix + w)
        mutations.add(prefix + w.capitalize())

    # Double word
    mutations.add(w + w)
    mutations.add(w.capitalize() + w)

    # Capitalize + leet
    cap_leet = w.capitalize().translate(LEET_MAP)
    mutations.add(cap_leet)
    for suffix in COMMON_SUFFIXES:
        mutations.add(cap_leet + suffix)

    return mutations


def hash_attack(target_hash, hash_type, dictionary):
    """Pure dictionary attack."""
    target_hash = target_hash.lower()
    for idx, word in enumerate(dictionary):
        h = _hash(word, hash_type)
        if h is None:
            return {"error": "Unsupported hash type"}
        if h == target_hash:
            return {
                "success": True,
                "password": word,
                "hash_type": hash_type,
                "attempts": idx + 1,
                "mode": "dictionary"
            }
    return {
        "success": False,
        "attempts": len(dictionary),
        "mode": "dictionary"
    }


def hash_attack_rule_based(target_hash, hash_type, dictionary):
    """
    Rule-based mutation attack.
    Applies common password mutations to every word in the dictionary.
    Returns the cracked password and which rule was used.
    """
    target_hash = target_hash.lower()
    total_attempts = 0

    for base_word in dictionary:
        candidates = generate_mutations(base_word)
        for candidate in candidates:
            total_attempts += 1
            h = _hash(candidate, hash_type)
            if h is None:
                return {"error": "Unsupported hash type"}
            if h == target_hash:
                return {
                    "success": True,
                    "password": candidate,
                    "base_word": base_word,
                    "hash_type": hash_type,
                    "attempts": total_attempts,
                    "mode": "rule-based"
                }

    return {
        "success": False,
        "attempts": total_attempts,
        "mode": "rule-based"
    }


def generate_hash(text, hash_type):
    if hash_type == 'md5':
        return hashlib.md5(text.encode()).hexdigest()
    elif hash_type == 'sha1':
        return hashlib.sha1(text.encode()).hexdigest()
    elif hash_type == 'sha256':
        return hashlib.sha256(text.encode()).hexdigest()
    return None
