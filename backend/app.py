from flask import Flask, jsonify, request, send_file
import io
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import os

app = Flask(__name__)
CORS(app)

# Database configuration
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'crypto.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

from modules.caesar import brute_force_ranked

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "service": "CryptoBreak API"}), 200

@app.route('/api/modules/caesar/brute-force', methods=['POST'])
def caesar_brute_force():
    from flask import request
    data = request.json
    if not data or 'ciphertext' not in data:
        return jsonify({"error": "Missing ciphertext"}), 400
    
    ciphertext = data['ciphertext']
    results = brute_force_ranked(ciphertext)
    return jsonify({"results": results}), 200

from modules.frequency import analyze_frequency
@app.route('/api/modules/frequency/analyze', methods=['POST'])
def frequency_analysis():
    from flask import request
    data = request.json
    if not data or 'text' not in data:
        return jsonify({"error": "Missing text"}), 400
    
    results_all, results_sorted, best_shift, chi_score, chi_drop, caesar_plaintext = analyze_frequency(data['text'])
    
    from utils.ai_confidence_engine import evaluate_candidates
    candidates = [{"plaintext": caesar_plaintext, "shift": best_shift, "local_score": max(20, min(100, int(100 - chi_score * 0.3)))}]
    ai_result = evaluate_candidates(candidates, "Frequency Analysis (Caesar)")
    ai_reasoning = ai_result.get('ai_reasoning', '') if ai_result else ''
    
    return jsonify({
        "results": results_sorted,          # frequency-sorted, only present letters (for mapping)
        "histogram": results_all,           # all A-Z alphabetical (for chart)
        "caesar_shift": best_shift,
        "caesar_chi_score": round(chi_score, 2),
        "caesar_plaintext": caesar_plaintext,
        "ai_reasoning": ai_reasoning
    }), 200

from modules.playfair import simulate_playfair
@app.route('/api/modules/playfair/simulate', methods=['POST'])
def playfair_simulation():
    from flask import request
    data = request.json
    if not data or 'text' not in data or 'key' not in data:
        return jsonify({"error": "Missing text or key"}), 400
    
    mode = data.get('mode', 'encrypt')
    result = simulate_playfair(data['text'], data['key'], mode)
    return jsonify(result), 200

from modules.hill import hill_known_plaintext_attack, hill_encrypt

@app.route('/api/modules/hill/encrypt', methods=['POST'])
def hill_encrypt_route():
    from flask import request
    data = request.json
    if not data or 'text' not in data or 'key_matrix' not in data:
        return jsonify({"error": "Missing text or key_matrix"}), 400
    try:
        result = hill_encrypt(data['text'], data['key_matrix'])
        return jsonify({"ciphertext": result}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/api/modules/hill/attack', methods=['POST'])
def hill_attack():
    from flask import request
    data = request.json
    if not data or 'plaintext' not in data or 'ciphertext' not in data or 'n' not in data:
        return jsonify({"error": "Missing parameters"}), 400

    result = hill_known_plaintext_attack(data['plaintext'], data['ciphertext'], int(data['n']))
    if "error" in result:
        return jsonify(result), 400
    return jsonify(result), 200

from modules.rsa_attack import generate_weak_rsa, simulate_rsa_attack
@app.route('/api/modules/rsa/generate', methods=['POST'])
def rsa_generate():
    from flask import request
    data = request.json
    bits = int(data.get('bits', 64))
    if bits > 128:
        return jsonify({"error": "Max 128 bits allowed for demo."}), 400
    
    keys = generate_weak_rsa(bits)
    return jsonify(keys), 200

@app.route('/api/modules/rsa/attack', methods=['POST'])
def rsa_attack():
    from flask import request
    data = request.json
    if not data or 'n' not in data or 'e' not in data:
        return jsonify({"error": "Missing parameters"}), 400
        
    result = simulate_rsa_attack(int(data['n']), int(data['e']))
    return jsonify(result), 200

from modules.hash import hash_attack, hash_attack_rule_based, generate_hash
@app.route('/api/modules/hash/generate', methods=['POST'])
def hash_gen():
    from flask import request
    data = request.json
    h = generate_hash(data['text'], data['hash_type'])
    return jsonify({"hash": h}), 200

@app.route('/api/modules/hash/attack', methods=['POST'])
def hash_atk():
    from flask import request
    data = request.json
    dictionary = [
        # Top 10
        "password", "123456", "qwerty", "admin", "iloveyou", "secret",
        "dragon", "letmein", "sunshine", "monkey",
        # Top 11-50
        "master", "welcome", "shadow", "michael", "football", "batman",
        "superman", "pass123", "test", "guest", "hello", "hello123",
        "abc123", "111111", "000000", "password1", "1234567", "12345678",
        "123456789", "1234567890", "qwerty123", "qwertyuiop", "asdfgh",
        "zxcvbn", "baseball", "soccer", "hockey", "dallas", "harley",
        "ranger", "jordan", "hunter", "buster", "thomas", "robert",
        "charlie", "daniel", "andrew", "jessica", "jennifer", "joshua",
        "george", "amanda", "whatever",
        # Common patterns  
        "password123", "pass1234", "user123", "login", "changeme",
        "pass", "root", "toor", "letmein1", "qwerty1", "abc",
        "trustno1", "starwars", "solo", "princess", "cheese",
        "hammer", "silver", "golfer", "wizard", "ninja", "samurai",
        "killer", "trigger", "maverick", "thunder", "lightning",
        "phoenix", "dragon1", "dragon123", "cobra", "viper", "falcon",
        # Years
        "2000", "2001", "2010", "2020", "2021", "2022", "2023", "2024",
        "1990", "1991", "1992", "1993", "1994", "1995", "1996",
        # Names
        "james", "john", "william", "david", "richard", "joseph",
        "thomas2", "charles", "christopher", "mark", "donald", "steven",
        "edward", "brian", "matthew", "anthony", "donald1",
        "mary", "patricia", "linda", "barbara", "elizabeth", "jennifer2",
        "maria", "susan", "margaret", "dorothy", "lisa", "karen",
        # Keyboard walks
        "1q2w3e", "1q2w3e4r", "qazwsx", "q1w2e3", "zxc123",
        "1qaz2wsx", "!qaz2wsx", "1qazxsw2",
        # Animals
        "tiger", "lion", "bear", "wolf", "eagle", "shark",
        "panda", "rabbit", "turtle", "parrot",
        # Words
        "love", "hate", "life", "live", "cool", "game", "play",
        "fire", "ice", "rock", "music", "movie", "money",
        "bank", "home", "house", "door", "car", "bike",
        # Tech
        "linux", "ubuntu", "debian", "windows", "apple", "google",
        "facebook", "twitter", "amazon", "netflix",
        "github", "python", "java", "mysql", "oracle", "cisco",
        # Leaks from RockYou / HaveIBeenPwned
        "123123", "111222333", "aaaaaa", "abcabc", "abcdef",
        "pass12", "pass01", "user", "temp", "demo", "default",
        "system", "public", "private", "test123", "testing",
        "admin123", "admin1", "administrator", "superuser",
        "superman1", "batman1", "spider", "spiderman",
        "captain", "ironman", "hulk", "thor", "loki",
    ]
    result = hash_attack(data['target_hash'], data['hash_type'], dictionary)
    extra_words = data.get('extra_words', [])
    if extra_words:
        combined = list(dict.fromkeys(extra_words + dictionary))  # extra first, deduped
        result = hash_attack(data['target_hash'], data['hash_type'], combined)
        result['wordlist_size'] = len(combined)
    else:
        result = hash_attack(data['target_hash'], data['hash_type'], dictionary)
        result['wordlist_size'] = len(dictionary)
    return jsonify(result), 200

@app.route('/api/modules/hash/attack-rules', methods=['POST'])
def hash_atk_rules():
    from flask import request
    data = request.json
    dictionary = [
        "password", "123456", "qwerty", "admin", "iloveyou", "secret",
        "dragon", "letmein", "sunshine", "monkey", "master", "welcome",
        "shadow", "michael", "football", "batman", "superman", "pass123",
        "test", "guest", "hello", "abc123", "111111", "baseball", "soccer",
        "hockey", "dallas", "harley", "ranger", "jordan", "hunter",
        "buster", "thomas", "robert", "charlie", "daniel", "andrew",
        "jessica", "jennifer", "joshua", "george", "amanda",
        "starwars", "solo", "princess", "wizard", "ninja", "samurai",
        "killer", "maverick", "thunder", "lightning", "phoenix",
        "tiger", "lion", "bear", "wolf", "eagle", "shark", "cobra",
        "james", "john", "william", "david", "richard", "joseph",
        "mary", "patricia", "linda", "barbara", "lisa", "karen",
        "love", "fire", "ice", "rock", "music", "money", "game",
        "linux", "windows", "apple", "google", "github", "python",
        "admin", "root", "user", "pass", "test", "temp", "demo",
    ]
    extra_words = data.get('extra_words', [])
    combined = list(dict.fromkeys(extra_words + dictionary))
    result = hash_attack_rule_based(data['target_hash'], data['hash_type'], combined)
    result['wordlist_size'] = len(combined)
    return jsonify(result), 200

from modules.dh import dh_exchange
@app.route('/api/modules/dh/simulate', methods=['POST'])
def dh_sim():
    from flask import request
    data = request.json
    result = dh_exchange(int(data['p']), int(data['g']), int(data['a']), int(data['b']))
    return jsonify(result), 200

from modules.vault import pack_cvault
@app.route('/api/vault/pack', methods=['POST'])
def vault_pack():
    from flask import request
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    unlock_timestamp = request.form.get('unlock_timestamp')
    if not unlock_timestamp:
        return jsonify({"error": "Missing unlock_timestamp"}), 400
    password = request.form.get('password', '')
    if not password or len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
        
    try:
        unlock_timestamp = int(unlock_timestamp)
    except ValueError:
        return jsonify({"error": "Invalid unlock_timestamp"}), 400

    # Optional expiry (close) timestamp
    close_timestamp = None
    close_ts_raw = request.form.get('close_timestamp', '').strip()
    if close_ts_raw:
        try:
            close_timestamp = int(close_ts_raw)
        except ValueError:
            return jsonify({"error": "Invalid close_timestamp"}), 400
        if close_timestamp <= unlock_timestamp:
            return jsonify({"error": "Expiry time must be after the unlock time."}), 400
        
    file_content = file.read()
    result = pack_cvault(file_content, file.filename, unlock_timestamp, password, close_timestamp)
    return jsonify(result), 200


# ── Vigenere Lab ─────────────────────────────────────────────────────────────
from modules.vigenere import full_vigenere_analysis, vigenere_encrypt, vigenere_decrypt

@app.route('/api/vigenere/analyze', methods=['POST'])
def vigenere_analyze():
    data = request.json
    if not data or 'ciphertext' not in data:
        return jsonify({"error": "Missing ciphertext"}), 400
    try:
        result = full_vigenere_analysis(data['ciphertext'])
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/vigenere/encrypt', methods=['POST'])
def vigenere_enc_dec():
    data = request.json
    if not data or 'text' not in data or 'key' not in data:
        return jsonify({"error": "Missing text or key"}), 400
    mode = data.get('mode', 'encrypt')
    try:
        if mode == 'encrypt':
            result = vigenere_encrypt(data['text'], data['key'])
        else:
            result = vigenere_decrypt(data['text'], data['key'])
        return jsonify({"result": result}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ── Investigation Lab ────────────────────────────────────────────────────────
from modules.investigator import investigate_cipher

@app.route('/api/investigate', methods=['POST'])
def investigate():

    data = request.json
    if not data or 'ciphertext' not in data:
        return jsonify({"error": "Missing ciphertext"}), 400
    ciphertext = data['ciphertext'].strip()
    if len(ciphertext) < 4:
        return jsonify({"error": "Ciphertext too short for analysis (min 4 chars)"}), 400
    try:
        result = investigate_cipher(ciphertext)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ── Chaos Theory Cipher ──────────────────────────────────────────────────────
from modules.chaos_cipher import chaos_encrypt, chaos_decrypt, chaos_sensitivity_demo, generate_lorenz_orbit

@app.route('/api/chaos/orbit', methods=['POST'])
def chaos_orbit():
    data = request.json or {}
    sigma = float(data.get('sigma', 10.0))
    rho   = float(data.get('rho', 28.0))
    beta  = float(data.get('beta', 2.667))
    x0    = float(data.get('x0', 0.1))
    y0    = float(data.get('y0', 0.0))
    z0    = float(data.get('z0', 0.0))
    orbit = generate_lorenz_orbit(sigma=sigma, rho=rho, beta=beta, x0=x0, y0=y0, z0=z0, steps=3000)
    return jsonify({"orbit": orbit}), 200

@app.route('/api/chaos/encrypt', methods=['POST'])
def chaos_enc():
    data = request.json or {}
    plaintext = data.get('plaintext', '')
    if not plaintext:
        return jsonify({"error": "Missing plaintext"}), 400
    if len(plaintext) > 500:
        return jsonify({"error": "Max 500 characters"}), 400
    try:
        result = chaos_encrypt(
            plaintext,
            sigma=float(data.get('sigma', 10.0)),
            rho=float(data.get('rho', 28.0)),
            beta=float(data.get('beta', 2.667)),
            x0=float(data.get('x0', 0.1)),
            y0=float(data.get('y0', 0.0)),
            z0=float(data.get('z0', 0.0)),
        )
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/chaos/decrypt', methods=['POST'])
def chaos_dec():
    data = request.json or {}
    ciphertext_hex = data.get('ciphertext_hex', '')
    if not ciphertext_hex:
        return jsonify({"error": "Missing ciphertext_hex"}), 400
    try:
        result = chaos_decrypt(
            ciphertext_hex,
            sigma=float(data.get('sigma', 10.0)),
            rho=float(data.get('rho', 28.0)),
            beta=float(data.get('beta', 2.667)),
            x0=float(data.get('x0', 0.1)),
            y0=float(data.get('y0', 0.0)),
            z0=float(data.get('z0', 0.0)),
        )
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/chaos/sensitivity', methods=['POST'])
def chaos_sensitivity():
    data = request.json or {}
    plaintext = data.get('plaintext', 'Hello Chaos!')
    if not plaintext:
        return jsonify({"error": "Missing plaintext"}), 400
    try:
        result = chaos_sensitivity_demo(
            plaintext,
            sigma=float(data.get('sigma', 10.0)),
            rho=float(data.get('rho', 28.0)),
            beta=float(data.get('beta', 2.667)),
            x0=float(data.get('x0', 0.1)),
        )
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── Shamir's Secret Sharing ───────────────────────────────────────────────────
from modules.secret_sharing import split_secret, reconstruct_secret, demo_insufficient_shares

@app.route('/api/secret-sharing/split', methods=['POST'])
def secret_split():
    data = request.json or {}
    secret = data.get('secret', '')
    if not secret:
        return jsonify({"error": "Missing secret"}), 400
    k = int(data.get('k', 3))
    n = int(data.get('n', 5))
    try:
        result = split_secret(secret, k, n)
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/secret-sharing/reconstruct', methods=['POST'])
def secret_reconstruct():
    data = request.json or {}
    shares = data.get('shares', [])
    secret_length = int(data.get('secret_length', 0))
    if not shares or secret_length == 0:
        return jsonify({"error": "Missing shares or secret_length"}), 400
    try:
        result = reconstruct_secret(shares, secret_length)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/secret-sharing/demo', methods=['POST'])
def secret_demo():
    data = request.json or {}
    secret = data.get('secret', 'TOP SECRET')
    k = int(data.get('k', 3))
    n = int(data.get('n', 5))
    try:
        result = demo_insufficient_shares(secret, k, n)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── Password Strength Analyzer ────────────────────────────────────────────────
from modules.password_analyzer import analyze_password

@app.route('/api/password/analyze', methods=['POST'])
def password_analyze():
    data = request.json or {}
    password = data.get('password', '')
    context_str = data.get('context', '')
    
    # Parse comma separated context string into a list
    context_list = []
    if context_str:
        context_list = [c.strip() for c in context_str.split(',') if c.strip()]
        
    if not password:
        return jsonify({"error": "Missing password"}), 400
    try:
        result = analyze_password(password, context=context_list)
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── Image Steganography ───────────────────────────────────────────────────────
import base64
from modules.steganography import encode_lsb, decode_lsb

@app.route('/api/stego/encode', methods=['POST'])
def stego_encode():
    data = request.json or {}
    image_b64 = data.get('image', '')
    text = data.get('text', '')
    if not image_b64 or not text:
        return jsonify({"error": "Missing image or text"}), 400
    try:
        if ',' in image_b64:
            image_b64 = image_b64.split(',')[1]
        image_bytes = base64.b64decode(image_b64)
        encoded_bytes = encode_lsb(image_bytes, text)
        encoded_b64 = base64.b64encode(encoded_bytes).decode('utf-8')
        return jsonify({"image": f"data:image/png;base64,{encoded_b64}"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/stego/decode', methods=['POST'])
def stego_decode():
    data = request.json or {}
    image_b64 = data.get('image', '')
    if not image_b64:
        return jsonify({"error": "Missing image"}), 400
    try:
        if ',' in image_b64:
            image_b64 = image_b64.split(',')[1]
        image_bytes = base64.b64decode(image_b64)
        extracted_text = decode_lsb(image_bytes)
        return jsonify({"text": extracted_text}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5000)

