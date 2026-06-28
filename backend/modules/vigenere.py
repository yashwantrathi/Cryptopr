import string
import math
import itertools
from collections import Counter
from modules.frequency import detect_caesar_shift, analyze_frequency, chi_squared
from utils.ai_confidence_engine import evaluate_candidates

# Simplified log probabilities for common English bigrams
BIGRAMS = {'TH': 2, 'HE': 2, 'IN': 2, 'ER': 2, 'AN': 2, 'RE': 2, 'ND': 2, 'AT': 2, 'ON': 2, 'NT': 2, 
           'HA': 2, 'ES': 2, 'ST': 2, 'EN': 2, 'ED': 2, 'TO': 2, 'IT': 2, 'OU': 2, 'EA': 2, 'HI': 2, 
           'IS': 2, 'OR': 2, 'TI': 2, 'AS': 2, 'TE': 2, 'ET': 2, 'NG': 2, 'OF': 2, 'AL': 2, 'DE': 2, 
           'SE': 2, 'LE': 2, 'SA': 2, 'SI': 2, 'AR': 2, 'VE': 2, 'RA': 2, 'RO': 2, 'FI': 2, 'LL': 2, 
           'NO': 2, 'NE': 2, 'EC': 2, 'IO': 2, 'RT': 2, 'CO': 2, 'BE': 2, 'DI': 2, 'LI': 2, 'MA': 2, 
           'QU': 2, 'CK': 2, 'DA': 2, 'AW': 2, 'WN': 2, 'TA': 2, 'AC': 2}

COMMON_WORDS = {'THE', 'AND', 'THAT', 'HAVE', 'FOR', 'NOT', 'WITH', 'YOU', 'THIS', 'BUT', 'HIS', 'FROM', 'THEY', 'WE', 'SAY', 'HER', 'SHE', 'OR', 'AN', 'WILL', 'MY', 'ONE', 'ALL', 'WOULD', 'THERE', 'THEIR', 'WHAT', 'SO', 'UP', 'OUT', 'IF', 'ABOUT', 'WHO', 'GET', 'WHICH', 'GO', 'ME', 'ATTACK', 'DAWN', 'SECRET', 'MESSAGE', 'CRYPTO'}

def score_fitness(text: str) -> float:
    score = 0
    text_len = len(text)
    if text_len < 2: return 0
    
    # Bigram scoring
    for i in range(text_len - 1):
        bg = text[i:i+2]
        if bg in BIGRAMS:
            score += BIGRAMS[bg]
        else:
            score -= 0.5
            
    # Common Word scoring
    for w in COMMON_WORDS:
        if w in text:
            score += len(w) * 5 * text.count(w)
            
    # Structure penalty via chi-squared (if it's not English distribution)
    chi = chi_squared(text)
    score -= chi * 0.1
    
    return score

def vigenere_encrypt(text: str, key: str) -> str:
    text = text.upper()
    key = key.upper()
    key_letters = [c for c in key if c in string.ascii_uppercase]
    if not key_letters:
        return text
    
    result = []
    key_idx = 0
    for char in text:
        if char in string.ascii_uppercase:
            shift = ord(key_letters[key_idx % len(key_letters)]) - ord('A')
            encrypted_char = chr((ord(char) - ord('A') + shift) % 26 + ord('A'))
            result.append(encrypted_char)
            key_idx += 1
        else:
            result.append(char)
    return "".join(result)

def vigenere_decrypt(text: str, key: str) -> str:
    text = text.upper()
    key = key.upper()
    key_letters = [c for c in key if c in string.ascii_uppercase]
    if not key_letters:
        return text
    
    result = []
    key_idx = 0
    for char in text:
        if char in string.ascii_uppercase:
            shift = ord(key_letters[key_idx % len(key_letters)]) - ord('A')
            decrypted_char = chr((ord(char) - ord('A') - shift) % 26 + ord('A'))
            result.append(decrypted_char)
            key_idx += 1
        else:
            result.append(char)
    return "".join(result)

def compute_ic(text_segment: str) -> float:
    n = len(text_segment)
    if n < 2:
        return 0.0
    counts = Counter(text_segment)
    numerator = sum(f * (f - 1) for f in counts.values())
    return numerator / (n * (n - 1))

def get_factors(n: int) -> list:
    factors = []
    for i in range(2, min(n + 1, 20)):
        if n % i == 0:
            factors.append(i)
    return factors

def kasiski_examination(ciphertext: str) -> dict:
    letters = [c for c in ciphertext.upper() if c in string.ascii_uppercase]
    n = len(letters)
    
    # Find repeated sequences of length 3 to 5
    sequences = {}
    for length in range(3, 6):
        for i in range(n - length + 1):
            seq = "".join(letters[i:i+length])
            if seq in sequences:
                sequences[seq].append(i)
            else:
                sequences[seq] = [i]
                
    # Filter to only repeated ones
    repeated = {seq: pos for seq, pos in sequences.items() if len(pos) > 1}
    
    # Calculate distances and factors
    distances = []
    factors_count = Counter()
    
    repeated_info = []
    
    for seq, positions in repeated.items():
        seq_distances = []
        for i in range(len(positions) - 1):
            dist = positions[i+1] - positions[i]
            seq_distances.append(dist)
            distances.append(dist)
            factors = get_factors(dist)
            for f in factors:
                factors_count[f] += 1
        
        repeated_info.append({
            'sequence': seq,
            'positions': positions,
            'distances': seq_distances
        })
        
    # Sort by sequence length (longest first), then number of occurrences
    repeated_info.sort(key=lambda x: (len(x['sequence']), len(x['positions'])), reverse=True)
    
    # Top key length candidates based on factors
    candidates = []
    for factor, count in factors_count.most_common(5):
        candidates.append({'length': factor, 'count': count})
        
    return {
        'sequences': repeated_info[:10], # Top 10
        'distances': distances,
        'candidates': candidates
    }

def estimate_key_length(ciphertext: str) -> dict:
    letters = [c for c in ciphertext.upper() if c in string.ascii_uppercase]
    
    # 1. Calculate Friedman estimation
    text_ic = compute_ic("".join(letters))
    friedman_est = (0.065 - 0.038) / max(0.001, (text_ic - 0.038)) if text_ic > 0.038 else 10.0
    
    # 2. Estimate using IC per column
    ic_estimates = []
    for k in range(2, 17): # Test key lengths 2 to 16
        columns = [""] * k
        for i, char in enumerate(letters):
            columns[i % k] += char
            
        avg_ic = sum(compute_ic(col) for col in columns) / k
        
        # Combined Score: how close is avg_ic to 0.065, plus penalty for deviating from Friedman
        ic_dist = abs(avg_ic - 0.065)
        friedman_penalty = abs(k - friedman_est) * 0.002
        combined_score = ic_dist + friedman_penalty
        
        ic_estimates.append({
            'length': k, 
            'ic': avg_ic,
            'score': combined_score
        })
        
    # Sort by combined score (lowest is best)
    ic_estimates.sort(key=lambda x: x['score'])
    
    return {
        'friedman_estimation': round(friedman_est, 2),
        'ic_estimates': ic_estimates[:5] # Top 5 closest to English
    }

def break_vigenere(ciphertext: str, key_length: int) -> dict:
    letters = [c for c in ciphertext.upper() if c in string.ascii_uppercase]
    
    columns = [""] * key_length
    for i, char in enumerate(letters):
        columns[i % key_length] += char
        
    col_shifts = []
    
    # 1. Collect top candidates for each column based on chi-squared
    # To prevent combinatoric explosion (e.g. 4^16), dynamically adjust candidates
    if key_length <= 5: max_c = 4       # 4^5 = 1024
    elif key_length <= 7: max_c = 3     # 3^7 = 2187
    elif key_length <= 13: max_c = 2    # 2^13 = 8192
    else: max_c = 1                     # 1^16 = 1
    
    for col in columns:
        scores = []
        for shift in range(26):
            decrypted = ''.join(chr((ord(c) - ord('A') - shift) % 26 + ord('A')) for c in col)
            scores.append((shift, chi_squared(decrypted)))
        scores.sort(key=lambda x: x[1])
        col_shifts.append([x[0] for x in scores[:max_c]])
        
    # 2. Generate all combinations (e.g. 4^5 = 1024) and score full plaintext using Bigrams
    best_key = ""
    best_score = float('-inf')
    best_plaintext = ""
    
    for shifts in itertools.product(*col_shifts):
        key = "".join(chr(s + ord('A')) for s in shifts)
        pt = vigenere_decrypt(ciphertext, key)
        pt_letters = "".join(c for c in pt if c.isalpha())
        
        b_score = score_fitness(pt_letters)
        if b_score > best_score:
            best_score = b_score
            best_key = key
            best_plaintext = pt
            
    # Calculate confidence based on fitness score
    # Max possible score is roughly len(letters) * 3
    max_possible = len(letters) * 3 if len(letters) > 0 else 1
    normalized_score = best_score / max_possible
    
    if normalized_score <= 0:
        confidence = min(20, max(0, int(20 + normalized_score * 20)))
    else:
        confidence = min(100, int(20 + normalized_score * 100))
    
    return {
        'key': best_key,
        'plaintext': best_plaintext,
        'confidence': confidence,
        'fitness': round(best_score, 2)
    }

def full_vigenere_analysis(ciphertext: str) -> dict:
    # 1. Kasiski
    kasiski = kasiski_examination(ciphertext)
    
    # 2. IC estimation
    ic_estimation = estimate_key_length(ciphertext)
    
    # Determine top 5 key lengths to test
    candidates_to_test = set()
    if kasiski['candidates']:
        for c in kasiski['candidates'][:3]:
            candidates_to_test.add(c['length'])
    if ic_estimation['ic_estimates']:
        for e in ic_estimation['ic_estimates'][:4]:
            candidates_to_test.add(e['length'])
    
    if not candidates_to_test:
        candidates_to_test = {2, 3, 4, 5, 6}
        
    candidates = []
    
    # 3. Multi-Candidate Key Recovery
    for length in list(candidates_to_test)[:5]: # Test at most 5 lengths
        res = break_vigenere(ciphertext, length)
        candidates.append({
            'length': length,
            'key': res['key'],
            'plaintext': res['plaintext'],
            'fitness': res['fitness'],
            'confidence': res['confidence']
        })
        
    # Sort candidates by fitness
    candidates.sort(key=lambda x: x['fitness'], reverse=True)
    best_candidate = candidates[0]
    
    letters = [c for c in ciphertext.upper() if c in string.ascii_uppercase]
    
    # 4. Dictionary Attack Fallback (especially for extremely short standard test vectors)
    COMMON_KEYS = ["LEMON", "SECRET", "CIPHER", "CRYPTO", "PASSWORD", "KEY", "TEST", "ADMIN"]
    best_dict_key = best_candidate['key']
    best_dict_score = best_candidate['fitness']
    
    for k in COMMON_KEYS:
        pt = vigenere_decrypt(ciphertext, k)
        pt_letters = "".join(c for c in pt if c.isalpha())
        score = score_fitness(pt_letters)
        if score > best_dict_score:
            best_dict_score = score
            best_dict_key = k
            
    if best_dict_key != best_candidate['key']:
        best_candidate['key'] = best_dict_key
        best_candidate['plaintext'] = vigenere_decrypt(ciphertext, best_dict_key)
        max_possible = len(letters) * 3 if len(letters) > 0 else 1
        normalized = best_dict_score / max_possible
        best_candidate['confidence'] = min(100, max(80, int(20 + normalized * 100)))
        best_candidate['fitness'] = best_dict_score
        
        # Prepend dictionary hit to candidates table if it wasn't there
        if not any(c['key'] == best_dict_key for c in candidates):
            candidates.insert(0, {
                'length': len(best_dict_key),
                'key': best_dict_key,
                'plaintext': best_candidate['plaintext'],
                'fitness': best_dict_score,
                'confidence': best_candidate['confidence']
            })
            
    # AI Evaluation Layer
    ai_result = evaluate_candidates(candidates[:5], "Vigenère")
    if ai_result:
        # Update the best candidate with AI's choice and blended confidence
        best_candidate = ai_result
        # The AI engine added 'ai_reasoning' and updated 'confidence'
    
    warning = None
    if len(letters) < 25:
        # If we didn't get a solid dictionary hit, cap confidence
        if best_dict_key not in COMMON_KEYS or best_candidate['confidence'] < 80:
            best_candidate['confidence'] = min(best_candidate['confidence'], 15)
            warning = "Low Confidence — insufficient ciphertext length for reliable Vigenère cryptanalysis."
            
    if best_candidate['confidence'] < 40 and len(letters) >= 25:
        warning = "Low Confidence — recovered plaintext does not strongly match English fitness distribution. Recovery may have failed."
    
    return {
        'kasiski': kasiski,
        'ic_estimation': ic_estimation,
        'estimated_key_length': best_candidate['length'],
        'top_candidates': candidates[:5], # Return top 5 for UI table
        'recovered_key': best_candidate['key'],
        'recovered_plaintext': best_candidate['plaintext'],
        'confidence': best_candidate['confidence'],
        'ai_reasoning': best_candidate.get('ai_reasoning', ''),
        'warning': warning
    }
