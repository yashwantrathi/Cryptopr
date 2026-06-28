def decrypt(ciphertext, shift):
    """Decrypts a Caesar ciphertext with a given shift."""
    plaintext = []
    for char in ciphertext:
        if char.isalpha():
            start = ord('A') if char.isupper() else ord('a')
            # Shift backwards for decryption
            decrypted_char = chr((ord(char) - start - shift) % 26 + start)
            plaintext.append(decrypted_char)
        else:
            plaintext.append(char)
    return "".join(plaintext)

def brute_force(ciphertext):
    """Attempts all 26 possible shifts and returns the results."""
    results = []
    for shift in range(26):
        results.append({
            "shift": shift,
            "plaintext": decrypt(ciphertext, shift)
        })
    return results

# Optional: Add english text scoring to rank the most likely plaintexts
def score_text(text):
    common_words = {"the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for", "not", "on", "with", "he", "as", "you", "do", "at"}
    words = text.lower().split()
    score = sum(1 for word in words if word in common_words)
    return score

def brute_force_ranked(ciphertext):
    results = brute_force(ciphertext)
    for result in results:
        # Score max out of 100 roughly
        result["fitness"] = min(100, score_text(result["plaintext"]) * 10)
    
    # Sort by fitness descending
    results.sort(key=lambda x: x["fitness"], reverse=True)
    
    from utils.ai_confidence_engine import evaluate_candidates
    ai_result = evaluate_candidates(results[:5], "Caesar")
    
    if ai_result:
        # Find the original candidate in results and remove it
        idx_to_remove = next((i for i, r in enumerate(results) if r["shift"] == ai_result["shift"]), 0)
        results.pop(idx_to_remove)
        # Insert the AI-evaluated best candidate at the top
        results.insert(0, ai_result)
        
    return results
