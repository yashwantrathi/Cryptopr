from collections import Counter
import string

# Standard English letter frequencies (for chi-squared scoring)
ENGLISH_FREQ = {
    'A': 0.082, 'B': 0.015, 'C': 0.028, 'D': 0.043, 'E': 0.127,
    'F': 0.022, 'G': 0.020, 'H': 0.061, 'I': 0.070, 'J': 0.002,
    'K': 0.008, 'L': 0.040, 'M': 0.024, 'N': 0.067, 'O': 0.075,
    'P': 0.019, 'Q': 0.001, 'R': 0.060, 'S': 0.063, 'T': 0.091,
    'U': 0.028, 'V': 0.010, 'W': 0.023, 'X': 0.001, 'Y': 0.020,
    'Z': 0.001
}

def chi_squared(text):
    """Lower score = more English-like."""
    text = text.upper()
    letters = [c for c in text if c in string.ascii_uppercase]
    n = len(letters)
    if n == 0:
        return float('inf')
    counts = Counter(letters)
    score = 0.0
    for letter in string.ascii_uppercase:
        observed = counts.get(letter, 0)
        expected = ENGLISH_FREQ[letter] * n
        score += ((observed - expected) ** 2) / expected
    return score

def detect_caesar_shift(text):
    """Find the most likely Caesar shift via chi-squared fitness and calculate drop ratio."""
    text = text.upper()
    scores = []
    for shift in range(26):
        decrypted = ''.join(
            chr((ord(c) - ord('A') - shift) % 26 + ord('A')) if c in string.ascii_uppercase else c
            for c in text
        )
        scores.append(chi_squared(decrypted))
        
    best_shift = scores.index(min(scores))
    best_score = scores[best_shift]
    
    avg_other = sum(s for i, s in enumerate(scores) if i != best_shift) / 25 if len(scores) > 1 else float('inf')
    chi_drop_ratio = best_score / avg_other if avg_other > 0 else 1.0
    
    return best_shift, best_score, chi_drop_ratio

def analyze_frequency(text):
    """Counts character frequency in text, ignoring non-alphabetic chars."""
    text = text.upper()
    letters_only = [char for char in text if char in string.ascii_uppercase]
    total_letters = len(letters_only)
    
    counts = Counter(letters_only)
    
    # Full A-Z results (for histogram display, alphabetical order)
    results = []
    for letter in string.ascii_uppercase:
        count = counts.get(letter, 0)
        percentage = (count / total_letters * 100) if total_letters > 0 else 0
        results.append({
            "letter": letter,
            "count": count,
            "percentage": round(percentage, 2)
        })
    
    # BUGFIX: Only include letters that APPEAR in the ciphertext (count > 0).
    # Mapping zero-frequency letters to E, T, A etc. produced corrupt substitutions.
    results_sorted = sorted(
        [r for r in results if r['count'] > 0],
        key=lambda x: x['count'],
        reverse=True
    )

    # Caesar shift detection via chi-squared
    best_shift, chi_score, chi_drop = detect_caesar_shift(text)
    caesar_plaintext = ''.join(
        chr((ord(c) - ord('A') - best_shift) % 26 + ord('A')) if c in string.ascii_uppercase else c
        for c in text
    )

    return results, results_sorted, best_shift, chi_score, chi_drop, caesar_plaintext
