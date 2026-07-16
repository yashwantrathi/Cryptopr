"""
investigator.py — Unknown Cipher Detection Engine v3
Analyses ciphertext metrics to identify the most likely cipher family.

v3 improvements:
- Chi-drop is the PRIMARY signal for Caesar (IC fails for pangrams)
- IC is primary signal for Vigenère/poly vs mono distinction
- Vigenère auto-attack via full_vigenere_analysis()
- Monoalphabetic frequency-map auto-attack
- Richer reasoning, all_reasonings returned
- Gradual confidence reduction for short texts
"""
import math
import string
from collections import Counter
from modules.frequency import analyze_frequency, chi_squared, detect_caesar_shift
from modules.caesar import brute_force_ranked


def compute_entropy(text: str) -> float:
    letters = [c for c in text.upper() if c in string.ascii_uppercase]
    n = len(letters)
    if n == 0:
        return 0.0
    counts = Counter(letters)
    return round(-sum((v / n) * math.log2(v / n) for v in counts.values()), 4)


def compute_ic(text: str) -> float:
    """
    Index of Coincidence.
    English plaintext ≈ 0.065
    Random / polyalphabetic ≈ 0.038
    Monoalphabetic cipher ≈ 0.065 (distribution preserved)
    Playfair (digraph sub) ≈ 0.045–0.055
    Vigenère (key len 4–6) ≈ 0.042–0.052
    NOTE: pangrams (all 26 letters) will have low IC ≈ 0.038 even for Caesar!
    """
    letters = [c for c in text.upper() if c in string.ascii_uppercase]
    n = len(letters)
    if n < 2:
        return 0.0
    counts = Counter(letters)
    numerator = sum(f * (f - 1) for f in counts.values())
    return round(numerator / (n * (n - 1)), 5)


def repeated_ngrams(text: str, n: int = 2) -> list:
    letters = [c for c in text.upper() if c in string.ascii_uppercase]
    grams = [''.join(letters[i:i + n]) for i in range(len(letters) - n + 1)]
    counts = Counter(grams)
    return [g for g, c in counts.most_common(8) if c > 1]


def compute_has_j(text: str) -> bool:
    letters = [c for c in text.upper() if c in string.ascii_uppercase]
    return 'J' in letters


def compute_even_length(text: str) -> bool:
    letters = [c for c in text.upper() if c in string.ascii_uppercase]
    return len(letters) % 2 == 0


def compute_friedman_key_length(ic: float) -> float:
    """Estimate Vigenère key length from IC via Friedman test."""
    if ic <= 0.038:
        return 20.0
    if ic >= 0.065:
        return 1.0
    try:
        return round((0.065 - 0.038) / max(0.0001, (ic - 0.038)), 2)
    except ZeroDivisionError:
        return 10.0


def get_all_shift_chis(text: str) -> list:
    """Return chi-squared scores for all 26 shifts."""
    text = text.upper()
    scores = []
    for shift in range(26):
        decrypted = ''.join(
            chr((ord(c) - ord('A') - shift) % 26 + ord('A')) if c in string.ascii_uppercase else c
            for c in text
        )
        scores.append(chi_squared(decrypted))
    return scores


def score_ciphers(
    ic: float,
    chi: float,       # best chi (lowest across all shifts)
    chi_drop: float,  # best_chi / mean_of_others  (lower = clearer winner)
    length: int,
    entropy: float,
    unique: int,
    has_j: bool,
    even_length: bool,
    bigram_count: int,
    trigram_count: int,
    all_shift_chis: list,
) -> tuple[dict, dict]:
    """
    Returns (raw_scores, reasonings). Each cipher scored 0–100 independently.
    """
    scores: dict = {}
    reasonings: dict = {}

    # ── Derived signals ──────────────────────────────────────────────────────
    # KEY INSIGHT: chi_drop alone does NOT separate Caesar from Vigenère for short texts.
    # Vigenère short samples (n<50) also have chi_drop ~0.10–0.20 by chance.
    # A TRUE Caesar must have BOTH low chi_drop AND low absolute chi (decrypted IS English).
    # English text has chi ≈ 15–40. A Vigenère text decrypted at best shift still has chi > 40.
    # We use chi < 45 as the "decrypted text is actually English" threshold.

    # chi is the ABSOLUTE chi-squared at the best shift (lower = more English-like)
    # chi_drop is the ratio of best_chi / mean_of_others (lower = clearer winner)
    # Real English at best shift: chi ≈ 15-40. Vigenère best shift: chi ≈ 45-80.
    # We use chi < 45 as the "decrypted text is actually English" threshold.
    very_strong_caesar = chi_drop < 0.20 and chi < 45    # Best shift is clearly English
    strong_caesar = chi_drop < 0.35 and chi < 45          # Good shift winner, English-like chi
    moderate_caesar = chi < 70 and chi_drop < 0.30        # Moderate signal


    near_english_ic = ic >= 0.060
    mid_ic = 0.045 <= ic < 0.060
    poly_ic = ic < 0.050
    very_poly_ic = ic < 0.042

    # Friedman estimate
    friedman_key = compute_friedman_key_length(ic)
    sorted_chis = sorted(all_shift_chis)
    second_best_chi = sorted_chis[1] if len(sorted_chis) > 1 else chi * 3

    # ── CAESAR ───────────────────────────────────────────────────────────────
    # PRIMARY signals: low chi_drop + LOW absolute chi (best shift actually produces English)
    # IC is NOT reliable for pangrams — skip IC gating here
    caesar = 0.0
    r_caesar = []

    if very_strong_caesar:
        r_caesar.append(f"Very strong Caesar signal: chi_drop={chi_drop:.3f}, chi={chi:.1f} — decrypted shift {all_shift_chis.index(min(all_shift_chis))} produces near-English text")
        caesar = 88 + (0.30 - chi_drop) * 30   # 88–97
    elif strong_caesar:
        r_caesar.append(f"Strong Caesar signal: chi_drop={chi_drop:.3f}, chi={chi:.1f} — one shift fits English frequency distribution significantly better")
        caesar = 55 + (0.50 - chi_drop) * 100 + (120 - chi) * 0.25
    elif moderate_caesar:
        r_caesar.append(f"Moderate Caesar signal: chi={chi:.1f} — best shift somewhat better than others")
        caesar = max(0, 1 - chi / 200) * 40

    # IC boost: near-English IC is additional confirmation (cipher IS monoalphabetic)
    if near_english_ic and caesar > 0:
        r_caesar.append(f"IoC={ic} near English (≈0.065) — confirms monoalphabetic frequency preservation")
        caesar = min(100, caesar + 12)
    elif poly_ic and not very_strong_caesar:
        r_caesar.append(f"Low IoC={ic} — low IC is unusual for Caesar (pangrams excepted); need decisive chi-drop")
        caesar *= 0.55

    if length < 15:
        r_caesar.append(f"Short text ({length} chars) — chi-squared is less reliable at this length")
        caesar *= 0.70

    scores['caesar'] = round(max(0, min(100, caesar)))
    reasonings['caesar'] = r_caesar

    # ── MONOALPHABETIC ───────────────────────────────────────────────────────
    # PRIMARY signal: high IC (distribution preserved) + high absolute chi at best shift
    #   (best shift does NOT produce English — it's not a simple Caesar shift)
    mono = 0.0
    r_mono = []

    if near_english_ic:
        r_mono.append(f"IoC={ic} matches English distribution — letter frequencies preserved (monoalphabetic trait)")
        ic_score = max(0, 1 - abs(ic - 0.065) / 0.030) * 65
        mono = ic_score

        if not very_strong_caesar and not strong_caesar:
            # No strong Caesar signal → general mono more likely
            r_mono.append("No strong Caesar chi signal — letter mapping is likely not a simple shift")
            mono += 25
        elif very_strong_caesar:
            r_mono.append("Strong Caesar chi signal — cipher is likely a Caesar shift, not general Monoalphabetic")
            mono *= 0.20
        elif strong_caesar:
            r_mono.append("Moderate Caesar chi signal — could be Caesar or Monoalphabetic")
            mono *= 0.60

        if unique >= 22:
            r_mono.append(f"High unique letter count ({unique}/26) — consistent with 1-to-1 substitution alphabet")
            mono += 8

    elif mid_ic:
        r_mono.append(f"IoC={ic} mid-range — partial frequency preservation, less likely full monoalphabetic")
        mono = 15

    if very_poly_ic:
        r_mono.append("Very low IoC — monoalphabetic cipher must preserve English IoC (≈0.065), this doesn't")
        mono *= 0.05

    scores['monoalphabetic'] = round(max(0, min(100, mono)))
    reasonings['monoalphabetic'] = r_mono

    # ── PLAYFAIR ─────────────────────────────────────────────────────────────
    # PRIMARY signals: mid IoC (0.045–0.060), even length, no J
    # ANTI-signal: strong chi_drop (that's Caesar territory)
    playfair = 0.0
    r_playfair = []

    if 0.035 < ic < 0.065:
        r_playfair.append(f"IoC={ic} in Playfair range (typically 0.045–0.060)")
        closeness = max(0, 1 - abs(ic - 0.050) / 0.020) * 50
        playfair = closeness

        if even_length:
            r_playfair.append("Ciphertext length is even — Playfair always produces even-length output")
            playfair += 18
        else:
            r_playfair.append("Odd length — Playfair always produces even length, this is a weak counter-signal")
            playfair *= 0.5

        if not has_j:
            r_playfair.append("Letter J absent — Playfair replaces J with I, so J never appears in ciphertext")
            playfair += 15

        if bigram_count >= 2:
            r_playfair.append(f"Repeated bigrams ({bigram_count}) — digraph ciphers show bigram patterns")
            playfair += 8

        # If IC is high (> 0.062) it's more monoalphabetic
        if ic > 0.060:
            r_playfair.append("IoC too high for Playfair — closer to monoalphabetic range")
            playfair *= 0.40

    # Strong chi-drop with low chi strongly suggests Caesar, not Playfair
    if very_strong_caesar:
        r_playfair.append("Very strong Caesar chi-drop — Caesar cipher is far more likely than Playfair")
        playfair *= 0.15
    elif strong_caesar:
        r_playfair.append("Strong Caesar chi signal — reduces Playfair probability significantly")
        playfair *= 0.35

    scores['playfair'] = round(max(0, min(100, playfair)))
    reasonings['playfair'] = r_playfair

    # ── HILL ─────────────────────────────────────────────────────────────────
    # PRIMARY signal: mid IoC + length divisible by block size
    hill = 0.0
    r_hill = []

    if 0.038 < ic < 0.065 and length >= 6:
        r_hill.append(f"IoC={ic} in mid-range — Hill cipher flattens but preserves partial structure")
        hill = max(0, 1 - abs(ic - 0.052) / 0.020) * 35

        if length % 2 == 0 or length % 3 == 0:
            r_hill.append(f"Length ({length}) divisible by 2 or 3 — consistent with Hill block cipher structure")
            hill += 10

        if unique >= 20:
            r_hill.append(f"High unique letter count ({unique}) suggests linear mixing across alphabet")
            hill += 8

        if not strong_caesar:
            r_hill.append("No dominant Caesar chi signal — consistent with matrix encryption (not a simple shift)")
            hill += 5

    if near_english_ic and very_strong_caesar:
        r_hill.append("Near-English IoC with strong Caesar chi — favors Caesar/Mono over Hill")
        hill *= 0.25

    scores['hill'] = round(max(0, min(100, hill)))
    reasonings['hill'] = r_hill

    # ── VIGENÈRE ─────────────────────────────────────────────────────────────
    # PRIMARY signal: low IC (polyalphabetic flattening)
    # IC is the MOST reliable Vigenère indicator — short text chi_drop is unreliable
    vigenere = 0.0
    r_vigenere = []

    if poly_ic:
        r_vigenere.append(f"IoC={ic} below 0.050 — polyalphabetic cipher flattens frequency distribution")
        # Score strongly based on how low IC is (more poly = higher confidence)
        vigenere = max(0, 1 - abs(ic - 0.042) / 0.015) * 70

        if 2 <= friedman_key <= 15:
            r_vigenere.append(f"Friedman key length estimate ≈ {friedman_key} — consistent with Vigenère key range (2–15)")
            vigenere += 12

        if trigram_count >= 2:
            r_vigenere.append(f"Repeated trigrams ({trigram_count}) — Kasiski test positive (periodic key pattern detected)")
            vigenere += 15

        if entropy > 3.8:
            r_vigenere.append(f"Entropy={entropy} bits — multiple alphabets increase apparent randomness")
            vigenere += 5

    elif very_poly_ic:
        r_vigenere.append(f"Very low IoC={ic} — could be Vigenère with a very long key")
        vigenere = 50

    # Near-English IC strongly rules out Vigenère
    if near_english_ic and very_strong_caesar:
        r_vigenere.append("Near-English IoC with strong Caesar chi signal — rules out Vigenère (would flatten IoC)")
        vigenere *= 0.03

    scores['vigenere'] = round(max(0, min(100, vigenere)))
    reasonings['vigenere'] = r_vigenere

    # ── TRANSPOSITION ──────────────────────────────────────────────────────────
    # PRIMARY signals: near-English IC (letters unchanged, only reordered) +
    # near-English entropy + NO strong chi shift (not a substitution cipher)
    # A transposition cipher preserves the letter frequency — IC ≈ 0.065 — but
    # the best Caesar shift will still produce a HIGH chi² (because the absolute
    # frequencies haven't changed, only order). This is the key distinguisher:
    # monoalphabetic: IC high AND chi at best shift is LOW (decrypts to English)
    # transposition:  IC high AND chi at best shift is STILL HIGH (already English freq!)
    transposition = 0.0
    r_transposition = []

    if near_english_ic:
        r_transposition.append(f"IoC={ic} near English (≈0.065) — letter frequencies preserved, consistent with transposition (reordering, not substitution)")
        transposition = max(0, 1 - abs(ic - 0.065) / 0.030) * 50

        # Key differentiator: for transposition, plaintext letter freq IS the ciphertext freq.
        # So chi_squared of the raw ciphertext (shift=0) should already be low/English-like.
        raw_chi = chi_squared(text_upper) if 'text_upper' not in dir() else sorted_chis[0] if all_shift_chis else 999
        raw_chi = all_shift_chis[0] if all_shift_chis else 999  # shift=0 chi
        if raw_chi < 60:
            r_transposition.append(f"Raw ciphertext chi²={raw_chi:.1f} already near English — letters are in English distribution (transposition preserves this)")
            transposition += 25

        # But if there's a very strong Caesar signal, substitution is more likely
        if very_strong_caesar or strong_caesar:
            r_transposition.append("Strong Caesar chi-drop present — substitution (Caesar) is more likely than transposition")
            transposition *= 0.15
        elif not strong_caesar:
            r_transposition.append("No strong Caesar shift signal — rules out simple substitution, supports transposition hypothesis")
            transposition += 10

        if length > 20:
            r_transposition.append(f"Text length ({length}) sufficient for transposition analysis")
            transposition += 5

    if very_poly_ic:
        r_transposition.append("Very low IoC — transposition preserves plaintext IoC (≈0.065); this low IC rules out transposition")
        transposition *= 0.0

    scores['transposition'] = round(max(0, min(100, transposition)))
    reasonings['transposition'] = r_transposition

    # ── UNKNOWN ──────────────────────────────────────────────────────────────
    top_score = max(v for k, v in scores.items() if k != 'transposition') if scores else 0
    if top_score < 30:
        unknown = 80
        r_unknown = [
            "No cipher family scored above 30% — statistical signal is too weak",
            "Text may be too short, use non-standard alphabet, or be a transposition cipher",
            "Consider manual analysis: try known-plaintext attack or sample matching",
        ]
    else:
        unknown = max(0, 25 - top_score * 0.25)
        r_unknown = ["Top cipher scored sufficiently — unknown classification is low priority"]

    scores['unknown'] = round(max(0, min(100, unknown)))
    reasonings['unknown'] = r_unknown

    return scores, reasonings


def get_attack_recommendation(top_cipher: str) -> dict:
    REC = {
        'caesar': {
            'name': 'Caesar Brute Force',
            'method': 'Exhaustive key search across all 26 shifts',
            'success_rate': 'Very High',
            'complexity': 'O(26n)',
            'auto_executable': True,
            'lab_tab': 'caesar',
        },
        'monoalphabetic': {
            'name': 'Frequency Analysis + Letter Mapping',
            'method': 'Map high-frequency cipher letters → E, T, A, O, I, N... then refine',
            'success_rate': 'High (long texts)',
            'complexity': 'O(n)',
            'auto_executable': True,
            'lab_tab': 'frequency',
        },
        'playfair': {
            'name': 'Digraph Frequency Analysis',
            'method': 'Map ciphertext digraphs to English digram distribution',
            'success_rate': 'Medium',
            'complexity': 'O(n²)',
            'auto_executable': False,
            'lab_tab': 'playfair',
        },
        'hill': {
            'name': 'Known-Plaintext Attack',
            'method': 'Recover key matrix K = P⁻¹ · C (mod 26) with plaintext pairs',
            'success_rate': 'High (with pairs)',
            'complexity': 'O(n³)',
            'auto_executable': False,
            'lab_tab': 'hill',
        },
        'vigenere': {
            'name': 'Kasiski + IC + Column Frequency',
            'method': 'Find key length via Kasiski/Friedman, then break each Caesar column',
            'success_rate': 'High (long texts)',
            'complexity': 'O(n²)',
            'auto_executable': True,
            'lab_tab': 'vigenere',
        },
        'transposition': {
            'name': 'Rail Fence / Columnar Transposition Analysis',
            'method': 'Try Rail Fence (rails 2–8) and Columnar Transposition (key len 2–10)',
            'success_rate': 'Medium',
            'complexity': 'O(n × k)',
            'auto_executable': False,
            'lab_tab': 'comparison',
        },
        'unknown': {
            'name': 'Manual Investigation Required',
            'method': 'Insufficient statistical signal — try known-plaintext or sample matching',
            'success_rate': 'Unknown',
            'complexity': 'N/A',
            'auto_executable': False,
            'lab_tab': 'comparison',
        },
    }
    return REC.get(top_cipher, REC['unknown'])


def mono_frequency_attack(text: str) -> dict:
    """
    Monoalphabetic frequency-map attack.
    Maps ciphertext letters (by frequency rank) → English frequency rank.
    """
    ENGLISH_RANK = list('ETAOINSHRDLCUMWFGYPBVKJXQZ')
    letters = [c for c in text.upper() if c in string.ascii_uppercase]
    if not letters:
        return {'executed': False, 'result': None, 'shift': None, 'confidence': 0}

    counts = Counter(letters)
    cipher_rank = [c for c, _ in counts.most_common()]

    mapping = {}
    for i, cipher_letter in enumerate(cipher_rank):
        if i < len(ENGLISH_RANK):
            mapping[cipher_letter] = ENGLISH_RANK[i]

    result_chars = []
    for char in text.upper():
        if char in string.ascii_uppercase:
            result_chars.append(mapping.get(char, char))
        else:
            result_chars.append(char)
    plaintext = ''.join(result_chars)

    chi = chi_squared(plaintext)
    confidence = round(max(15, min(85, 85 - chi * 0.25)))

    return {
        'executed': True,
        'result': plaintext,
        'shift': None,
        'confidence': confidence,
        'method': 'frequency_map',
        'ai_reasoning': (
            f'Monoalphabetic frequency mapping applied. '
            f'Ciphertext letters were ranked by frequency and substituted with English letter frequency order (E, T, A, O, I, N...). '
            f'Chi² of result: {chi:.1f}. '
            f'Note: this is a first-approximation — use the Frequency Analysis lab to refine individual letter mappings.'
        ),
    }


def investigate_cipher(ciphertext: str) -> dict:
    """Full investigation pipeline v3."""
    text_upper = ciphertext.upper()
    letters = [c for c in text_upper if c in string.ascii_uppercase]

    # ── PHASE 1: Preliminary ────────────────────────────────────────────────
    length = len(letters)
    unique = len(set(letters))
    entropy = compute_entropy(text_upper)
    ic = compute_ic(text_upper)
    bigrams = repeated_ngrams(text_upper, 2)
    trigrams = repeated_ngrams(text_upper, 3)
    has_j = compute_has_j(text_upper)
    even_length = compute_even_length(text_upper)
    friedman_key = compute_friedman_key_length(ic)

    # ── PHASE 2: Frequency analysis ──────────────────────────────────────────
    results_all, results_sorted, best_shift, chi_score, chi_drop, caesar_plaintext = analyze_frequency(text_upper)
    histogram = results_all
    all_shift_chis = get_all_shift_chis(text_upper)

    # Top bigrams with counts
    from collections import Counter as _Counter
    all_letters = [c for c in text_upper if c in string.ascii_uppercase]
    raw_bigrams_counted = _Counter(
        ''.join(all_letters[i:i+2]) for i in range(len(all_letters) - 1)
    )
    top_bigrams_with_counts = [
        {'bigram': bg, 'count': cnt}
        for bg, cnt in raw_bigrams_counted.most_common(10)
        if cnt > 1
    ]

    # ── PHASE 3: Cipher Detection ─────────────────────────────────────────────
    cipher_scores, reasonings = score_ciphers(
        ic, chi_score, chi_drop, length, entropy, unique,
        has_j, even_length,
        len(bigrams), len(trigrams),
        all_shift_chis,
    )

    # Select top cipher — exclude 'unknown' and 'transposition' from lead competition first
    competitive = {k: v for k, v in cipher_scores.items() if k not in ('unknown',)}
    top_cipher = max(competitive, key=lambda k: competitive[k])
    top_score = competitive[top_cipher]

    if top_score < 25:
        top_cipher = 'unknown'
        top_confidence = cipher_scores['unknown']
    else:
        top_confidence = top_score

    # Gradual confidence penalty for short texts (not a hard cap)
    if length < 20 and top_cipher != 'unknown':
        penalty = (20 - length) / 20
        top_confidence = round(top_confidence * (1 - penalty * 0.45))

    # ── PHASE 4: Attack Recommendation ────────────────────────────────────────
    attack_rec = get_attack_recommendation(top_cipher)

    # ── PHASE 5: Auto-Attack ──────────────────────────────────────────────────
    auto_attack = {'executed': False, 'result': None, 'shift': None, 'confidence': 0}

    # --- Caesar auto-attack ---
    if top_cipher == 'caesar' or cipher_scores.get('caesar', 0) >= 50:
        try:
            ranked = brute_force_ranked(text_upper)
            if ranked:
                top = ranked[0]
                chi_of_result = chi_squared(top['plaintext'])
                conf = round(max(20, min(99, 95 - chi_of_result * 0.3)))
                auto_attack = {
                    'executed': True,
                    'result': top['plaintext'],
                    'shift': top['shift'],
                    'confidence': top.get('confidence', conf),
                    'ai_reasoning': top.get('ai_reasoning', ''),
                    'all_candidates': ranked[:5],
                    'method': 'caesar_brute_force',
                }
        except Exception:
            pass

    # --- Monoalphabetic auto-attack (if Caesar didn't fire) ---
    if (top_cipher == 'monoalphabetic' or cipher_scores.get('monoalphabetic', 0) >= 50) \
            and not auto_attack.get('executed'):
        try:
            mono_result = mono_frequency_attack(text_upper)
            if mono_result.get('executed'):
                auto_attack = mono_result
        except Exception:
            pass

    # --- Vigenère auto-attack ---
    if (top_cipher == 'vigenere' or cipher_scores.get('vigenere', 0) >= 35) \
            and not auto_attack.get('executed') and length >= 20:
        try:
            from modules.vigenere import full_vigenere_analysis
            vig_result = full_vigenere_analysis(text_upper)
            auto_attack = {
                'executed': True,
                'result': vig_result.get('recovered_plaintext', ''),
                'shift': None,
                'confidence': vig_result.get('confidence', 0),
                'ai_reasoning': vig_result.get('ai_reasoning', ''),
                'method': 'vigenere_kasiski',
                'vigenere_key': vig_result.get('recovered_key', ''),
                'vigenere_candidates': vig_result.get('top_candidates', []),
                'kasiski': vig_result.get('kasiski', {}),
                'estimated_key_length': vig_result.get('estimated_key_length'),
                'warning': vig_result.get('warning'),
            }
        except Exception:
            pass

    return {
        'metrics': {
            'length': length,
            'unique_letters': unique,
            'entropy': entropy,
            'ic': ic,
            'repeated_bigrams': bigrams[:6],
            'repeated_trigrams': trigrams[:4],
            'has_j': has_j,
            'even_length': even_length,
            'friedman_key_estimate': friedman_key,
        },
        'histogram': histogram,
        'frequencies': results_sorted,
        'caesar_shift': best_shift,
        'caesar_chi_score': round(chi_score, 2),
        'caesar_plaintext': caesar_plaintext,
        'all_shift_chis': [round(v, 2) for v in all_shift_chis],
        'top_bigrams': top_bigrams_with_counts,
        'cipher_scores': cipher_scores,
        'all_reasonings': reasonings,
        'reasoning': reasonings.get(top_cipher, []),
        'top_cipher': top_cipher,
        'top_confidence': top_confidence,
        'attack_recommendation': attack_rec,
        'auto_attack': auto_attack,
    }
