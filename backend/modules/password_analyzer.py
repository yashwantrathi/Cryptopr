"""
Password Strength Analyzer
===========================
Uses Information Theory (Shannon Entropy) + pattern analysis to evaluate
password security. This is the same mathematical foundation used in
cryptographic key strength evaluation.

Shannon Entropy:  H = -Σ p(x) log₂ p(x)
Crack Time:       T = pool_size^length / guesses_per_second

Modules covered:
  - Shannon entropy (Information Theory)
  - Character pool size (combinatorics)
  - Pattern recognition (frequency analysis concepts)
  - Time complexity (Big-O / cryptographic hardness)
"""

import re
import math
import string


# ── Character pool sizes ──────────────────────────────────────────────────────
POOLS = {
    'lowercase':   26,
    'uppercase':   26,
    'digits':      10,
    'symbols':     32,
    'space':        1,
    'extended':   128,
}

# Modern GPU hashcat speeds (guesses/second) per algorithm
CRACK_SPEEDS = {
    'MD5':    60_000_000_000,   # 60 billion/s
    'SHA1':   22_000_000_000,
    'SHA256':  9_000_000_000,
    'bcrypt':        100_000,   # intentionally slow
}

# Common weak patterns
KEYBOARD_WALKS = ['qwerty', 'asdfgh', 'zxcvbn', 'qazwsx', '12345', '09876',
                  'abcdef', 'zyxwvu', 'qwertyuiop', '1q2w3e4r']

COMMON_WORDS = {
    'password', 'pass', 'secret', 'admin', 'root', 'login', 'welcome',
    'monkey', 'dragon', 'master', 'shadow', 'sunshine', 'princess',
    'batman', 'superman', 'iloveyou', 'letmein', 'trustno1',
    'hello', 'test', 'user', 'guest', 'default', 'temp'
}

COMMON_PATTERNS = [
    (r'(.)\1{2,}',          'Repeated characters (e.g. aaaa)'),
    (r'012|123|234|345|456|567|678|789|890', 'Sequential numbers'),
    (r'abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz',
                            'Sequential letters'),
    (r'\d{4}$',             'Year at end (e.g. 1999, 2024)'),
    (r'^[A-Z][a-z]+\d+$',   'CapWordNumber pattern'),
    (r'^[a-z]+\d+$',        'wordNumber pattern'),
    (r'[!@#$]{1}$',         'Single symbol at end only'),
]


# ── Core functions ────────────────────────────────────────────────────────────

def _compute_pool(password: str) -> int:
    pool = 0
    if re.search(r'[a-z]', password): pool += POOLS['lowercase']
    if re.search(r'[A-Z]', password): pool += POOLS['uppercase']
    if re.search(r'\d',    password): pool += POOLS['digits']
    if re.search(r'[!@#$%^&*()\-_=+\[\]{};\':"\\|,.<>/?`~]', password): pool += POOLS['symbols']
    if ' ' in password: pool += POOLS['space']
    return max(pool, 1)


def _shannon_entropy(password: str) -> float:
    """Shannon entropy in bits: H = -Σ p(x) log₂ p(x)"""
    if not password:
        return 0.0
    freq = {}
    for ch in password:
        freq[ch] = freq.get(ch, 0) + 1
    n = len(password)
    entropy = -sum((c / n) * math.log2(c / n) for c in freq.values())
    return round(entropy * n, 2)  # total bits


def _pool_entropy(password: str) -> float:
    """Theoretical max entropy: log₂(pool^length)"""
    pool = _compute_pool(password)
    return round(math.log2(pool) * len(password), 2)


def _crack_time_seconds(password: str, algorithm: str = 'SHA256') -> float:
    pool = _compute_pool(password)
    combinations = pool ** len(password)
    speed = CRACK_SPEEDS.get(algorithm, CRACK_SPEEDS['SHA256'])
    return combinations / speed


def _format_time(seconds: float) -> str:
    if seconds < 0.001:     return 'Instantly (< 1ms)'
    if seconds < 1:         return f'{seconds * 1000:.1f} milliseconds'
    if seconds < 60:        return f'{seconds:.1f} seconds'
    if seconds < 3600:      return f'{seconds / 60:.1f} minutes'
    if seconds < 86400:     return f'{seconds / 3600:.1f} hours'
    if seconds < 2_592_000: return f'{seconds / 86400:.1f} days'
    if seconds < 31_536_000:return f'{seconds / 2_592_000:.1f} months'
    if seconds < 3.15e9:    return f'{seconds / 31_536_000:.1f} years'
    if seconds < 3.15e12:   return f'{seconds / 31_536_000 / 1000:.1f} thousand years'
    if seconds < 3.15e15:   return f'{seconds / 31_536_000 / 1_000_000:.1f} million years'
    return 'Longer than the age of the universe'


def _detect_patterns(password: str, context: list = None) -> list:
    found = []
    low = password.lower()

    # Personal Context checks
    if context:
        for item in context:
            item_str = str(item).strip().lower()
            if len(item_str) >= 2 and item_str in low:
                found.append(f'Contains personal context: "{item_str}"')

    # Common words
    for word in COMMON_WORDS:
        if word in low:
            found.append(f'Contains common word: "{word}"')

    # Keyboard walks
    for walk in KEYBOARD_WALKS:
        if walk in low:
            found.append(f'Keyboard walk pattern: "{walk}"')

    # Regex patterns
    for pattern, label in COMMON_PATTERNS:
        if re.search(pattern, low, re.IGNORECASE):
            found.append(label)

    return found


def _score_password(password: str, context: list = None) -> dict:
    """Returns a 0-100 score with breakdown."""
    if not password:
        return {'score': 0, 'grade': 'None', 'color': '#6b7280'}

    # Base: pool entropy contribution (up to 60 pts)
    pool_ent = _pool_entropy(password)
    entropy_score = min(60, int(pool_ent * 1.0))

    # Shannon entropy bonus (up to 20 pts)
    shannon = _shannon_entropy(password)
    shannon_bonus = min(20, int(shannon * 0.5))

    # Length bonus (up to 20 pts)
    length_bonus = min(20, max(0, (len(password) - 6) * 2))

    # Pattern penalties
    patterns = _detect_patterns(password, context)
    
    # Calculate penalty. Context matches get a severe penalty.
    penalty = 0
    context_matches = sum(1 for p in patterns if "personal context" in p)
    regular_patterns = len(patterns) - context_matches
    
    penalty += regular_patterns * 8
    penalty += context_matches * 40  # Even heavier penalty for personal info

    raw = entropy_score + shannon_bonus + length_bonus - penalty
    score = max(0, min(100, raw))
    
    # Hard cap the score if personal context is used
    if context_matches > 0:
        score = min(score, 35)  # Max score of 35 (Weak) if personal context is present

    if score < 20:   grade, color = 'Critically Weak', '#ef4444'
    elif score < 40: grade, color = 'Weak',            '#f97316'
    elif score < 60: grade, color = 'Fair',            '#facc15'
    elif score < 80: grade, color = 'Strong',          '#84cc16'
    else:            grade, color = 'Very Strong',     '#00ff41'

    return {
        'score': score,
        'grade': grade,
        'color': color,
        'entropy_score': entropy_score,
        'shannon_bonus': shannon_bonus,
        'length_bonus': length_bonus,
        'penalty': penalty,
    }


# ── Public API ────────────────────────────────────────────────────────────────

def analyze_password(password: str, context: list = None) -> dict:
    """
    Full password analysis.
    Returns entropy, crack times, patterns, score, and suggestions.
    """
    if len(password) > 200:
        raise ValueError('Password too long')

    pool = _compute_pool(password)
    pool_entropy = _pool_entropy(password)
    shannon_entropy = _shannon_entropy(password)
    patterns = _detect_patterns(password, context)
    score_data = _score_password(password, context)

    # Crack times for all algorithms
    crack_times = {}
    for algo, speed in CRACK_SPEEDS.items():
        secs = _crack_time_seconds(password, algo)
        crack_times[algo] = {
            'seconds': secs,
            'human': _format_time(secs),
            'speed_bps': speed,
        }

    # Character composition
    composition = {
        'lowercase': len(re.findall(r'[a-z]', password)),
        'uppercase': len(re.findall(r'[A-Z]', password)),
        'digits':    len(re.findall(r'\d', password)),
        'symbols':   len(re.findall(r'[^a-zA-Z0-9]', password)),
    }

    # Build suggestions
    suggestions = []
    if len(password) < 12:
        suggestions.append('Increase length to at least 12 characters')
    if composition['uppercase'] == 0:
        suggestions.append('Add uppercase letters (A-Z)')
    if composition['digits'] == 0:
        suggestions.append('Add numbers (0-9)')
    if composition['symbols'] == 0:
        suggestions.append('Add symbols (!@#$%...)')
    if any("personal context" in p for p in patterns):
        suggestions.append('CRITICAL: Remove personal information (name, DOB, username) from your password.')
    elif patterns:
        suggestions.append('Avoid predictable patterns and dictionary words')
    if not suggestions:
        suggestions.append('Great password! Consider using a password manager to store it safely.')

    # Entropy breakdown for chart
    entropy_breakdown = [
        {'label': 'Pool entropy',    'bits': pool_entropy,    'desc': f'log₂({pool}^{len(password)})'},
        {'label': 'Shannon entropy', 'bits': shannon_entropy, 'desc': 'Character distribution'},
    ]

    return {
        'password_length': len(password),
        'character_pool': pool,
        'pool_entropy_bits': pool_entropy,
        'shannon_entropy_bits': shannon_entropy,
        'combinations': pool ** len(password),
        'composition': composition,
        'patterns_found': patterns,
        'crack_times': crack_times,
        'score': score_data['score'],
        'grade': score_data['grade'],
        'color': score_data['color'],
        'score_breakdown': {
            'entropy_score': score_data['entropy_score'],
            'shannon_bonus': score_data['shannon_bonus'],
            'length_bonus': score_data['length_bonus'],
            'penalty': score_data['penalty'],
        },
        'suggestions': suggestions,
        'entropy_breakdown': entropy_breakdown,
    }
