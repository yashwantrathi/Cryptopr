def generate_playfair_matrix(key):
    """Generates a 5x5 Playfair matrix from a keyword."""
    key = key.upper().replace("J", "I")
    matrix = []
    used_chars = set()
    
    # Process key
    for char in key:
        if char.isalpha() and char not in used_chars:
            matrix.append(char)
            used_chars.add(char)
            
    # Process remaining alphabet
    for char in "ABCDEFGHIKLMNOPQRSTUVWXYZ":
        if char not in used_chars:
            matrix.append(char)
            used_chars.add(char)
            
    # Reshape to 5x5
    return [matrix[i:i+5] for i in range(0, 25, 5)]

def get_position(matrix, char):
    for row in range(5):
        for col in range(5):
            if matrix[row][col] == char:
                return row, col
    return -1, -1

def simulate_playfair(text, key, mode="encrypt"):
    """Simulates Playfair encryption/decryption step-by-step for visualization."""
    matrix = generate_playfair_matrix(key)
    
    # Prepare text
    text = text.upper().replace("J", "I")
    cleaned_text = [c for c in text if c.isalpha()]
    
    # Create digraphs
    digraphs = []
    i = 0
    while i < len(cleaned_text):
        char1 = cleaned_text[i]
        if i + 1 < len(cleaned_text):
            char2 = cleaned_text[i+1]
            if char1 == char2:
                digraphs.append((char1, 'X'))
                i += 1
            else:
                digraphs.append((char1, char2))
                i += 2
        else:
            digraphs.append((char1, 'X'))
            i += 1
            
    steps = []
    result_text = []
    
    for pair in digraphs:
        r1, c1 = get_position(matrix, pair[0])
        r2, c2 = get_position(matrix, pair[1])
        
        step_info = {
            "pair": "".join(pair),
            "pos1": [r1, c1],
            "pos2": [r2, c2],
            "rule": "",
            "result_pair": ""
        }
        
        res1, res2 = '', ''
        shift = 1 if mode == "encrypt" else -1
        
        if r1 == r2:
            step_info["rule"] = "Same Row"
            res1 = matrix[r1][(c1 + shift) % 5]
            res2 = matrix[r2][(c2 + shift) % 5]
        elif c1 == c2:
            step_info["rule"] = "Same Column"
            res1 = matrix[(r1 + shift) % 5][c1]
            res2 = matrix[(r2 + shift) % 5][c2]
        else:
            step_info["rule"] = "Rectangle"
            res1 = matrix[r1][c2]
            res2 = matrix[r2][c1]
            
        step_info["result_pair"] = res1 + res2
        steps.append(step_info)
        result_text.append(res1 + res2)
        
    return {
        "matrix": matrix,
        "steps": steps,
        "result": "".join(result_text)
    }
