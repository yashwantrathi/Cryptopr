# CryptoBreak

> **Project Name:** CryptoBreak  
> **Type:** Full-Stack Cryptography Education & Analysis Platform

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Project File Structure](#4-project-file-structure)
5. [Backend — Modules & API](#5-backend--modules--api)
   - 5.1 [Caesar Cipher](#51-caesar-cipher)
   - 5.2 [Frequency Analysis](#52-frequency-analysis)
   - 5.3 [Playfair Cipher](#53-playfair-cipher)
   - 5.4 [Hill Cipher](#54-hill-cipher)
   - 5.5 [RSA Attack Simulator](#55-rsa-attack-simulator)
   - 5.6 [Hash Attack Engine](#56-hash-attack-engine)
   - 5.7 [Diffie-Hellman Key Exchange](#57-diffie-hellman-key-exchange)
   - 5.8 [Vigenère Cipher Lab](#58-vigenère-cipher-lab)
   - 5.9 [Chaos Theory Cipher](#59-chaos-theory-cipher)
   - 5.10 [Shamir's Secret Sharing](#510-shamirs-secret-sharing)
   - 5.11 [Password Strength Analyzer](#511-password-strength-analyzer)
   - 5.12 [Image Steganography](#512-image-steganography)
   - 5.13 [Investigation Lab (Cipher Detector)](#513-investigation-lab-cipher-detector)
   - 5.14 [CryptoVault](#514-cryptovault)
   - 5.15 [AI Confidence Engine](#515-ai-confidence-engine)
6. [Frontend — Pages & Components](#6-frontend--pages--components)
7. [API Reference (All Endpoints)](#7-api-reference-all-endpoints)
8. [Database](#8-database)
9. [Security Design Decisions](#9-security-design-decisions)
10. [Mathematical Concepts Covered](#10-mathematical-concepts-covered)
11. [Setup & Running the Project](#11-setup--running-the-project)
12. [Dependencies](#12-dependencies)

---

## 1. Project Overview

**CryptoBreak** is a full-stack, interactive cryptography education and analysis platform. It allows users to:

- **Learn** classical and modern cryptographic techniques through live, hands-on labs.
- **Break / crack** classical ciphers using automated attacks (brute force, frequency analysis, known-plaintext, etc.).
- **Simulate** modern cryptographic protocols (RSA, Diffie-Hellman, Shamir's Secret Sharing).
- **Analyze** password strength using information-theoretic models.
- **Hide and reveal** secret messages in images using LSB steganography.
- **Lock files** in time-encrypted vaults (AES-256-CBC, PBKDF2-derived keys).
- **Identify** unknown ciphertexts using statistical analysis (IC, Chi-squared, entropy, n-gram scoring).

The platform is designed as an **educational tool** for students and practitioners of cryptography, demonstrating both the mathematical beauty and the practical vulnerabilities of cryptographic systems.

---

## 2. System Architecture

```
┌───────────────────────────────────────────────────────────────┐
│                         FRONTEND                              │
│  React 19 + TypeScript + Vite + TailwindCSS                   │
│                                                               │
│  LandingPage → Dashboard → CryptoLab → InvestigationLab       │
│                          → CryptoVault                        │
│                          → SystemValidation                   │
│                                                               │
│  Module Components (12 crypto labs):                          │
│  Caesar, Frequency, Playfair, Hill, RSA, Hash, DH, Vigenere,  │
│  Chaos, SecretSharing, Password, Steganography                │
│                                                               │
│  HTTP Requests (Axios) → localhost:5000                        │
└───────────────────┬───────────────────────────────────────────┘
                    │  REST API (JSON)
                    ▼
┌───────────────────────────────────────────────────────────────┐
│                         BACKEND                               │
│  Python Flask + Flask-CORS + Flask-SQLAlchemy                 │
│  Port: 5000                                                   │
│                                                               │
│  Modules:                                                     │
│  caesar.py, frequency.py, playfair.py, hill.py, rsa_attack.py │
│  hash.py, dh.py, vigenere.py, chaos_cipher.py,               │
│  secret_sharing.py, password_analyzer.py, steganography.py,  │
│  investigator.py, vault.py                                    │
│                                                               │
│  Utils:                                                       │
│  ai_confidence_engine.py  (Gemini API — currently disabled)   │
│                                                               │
│  Database: SQLite (crypto.db) via SQLAlchemy                  │
└───────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack

### Backend
| Technology | Version / Detail | Purpose |
|---|---|---|
| Python | 3.x | Core language |
| Flask | latest | REST API web framework |
| Flask-CORS | latest | Cross-Origin request handling |
| Flask-SQLAlchemy | latest | ORM / Database layer |
| SQLite | built-in | Local database (`crypto.db`) |
| PyCryptodome | latest | AES-256-CBC encryption (vault) |
| cryptography (Fernet) | latest | Steganography payload encryption |
| Pillow (PIL) | latest | Image processing (steganography) |
| NumPy | latest | Matrix operations (Hill cipher) |
| SymPy | latest | Modular matrix inverse (Hill cipher) |
| hashlib | built-in | SHA-256, SHA-1, MD5 |
| Google Generative AI | optional | AI Confidence Engine (Gemini) |
| python-dotenv | latest | Environment variable management |

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 19.2.6 | UI framework |
| TypeScript | ~6.0.2 | Type safety |
| Vite | 8.0.12 | Build tool / dev server |
| TailwindCSS | 3.4.19 | Utility-first CSS |
| Framer Motion | 12.40.0 | Animations |
| Axios | 1.16.1 | HTTP client |
| Recharts | 3.8.1 | Data visualization / charts |
| Three.js | 0.184.0 | 3D Lorenz attractor visualization |
| Lucide React | 1.17.0 | Icons |
| React Router DOM | 7.16.0 | Client-side routing |
| CryptoJS | 4.2.0 | Client-side AES decryption (vault unlock) |

---

## 4. Project File Structure

```
cryptopr/
├── backend/
│   ├── app.py                          # Main Flask application, all API routes (497 lines)
│   ├── .env                            # Environment variables (GEMINI_API_KEY)
│   ├── crypto.db                       # SQLite database (auto-generated)
│   ├── sample_cvault_test.json         # Sample vault test file
│   ├── debug_vault_test.py             # Vault debugging script
│   ├── test_stego.py                   # Steganography test script
│   ├── modules/
│   │   ├── caesar.py                   # Caesar cipher brute-force + scoring
│   │   ├── frequency.py                # Letter frequency analysis + chi-squared
│   │   ├── playfair.py                 # Playfair cipher encrypt/decrypt simulation
│   │   ├── hill.py                     # Hill cipher encrypt + known-plaintext attack
│   │   ├── rsa_attack.py               # Weak RSA key generation + Pollard's rho attack
│   │   ├── hash.py                     # Hash generation + dictionary/rule-based attack
│   │   ├── dh.py                       # Diffie-Hellman exchange + MITM simulation
│   │   ├── vigenere.py                 # Vigenère encrypt/decrypt + full cryptanalysis
│   │   ├── chaos_cipher.py             # Lorenz attractor stream cipher (RK4)
│   │   ├── secret_sharing.py           # Shamir's (k,n) secret sharing over GF(p)
│   │   ├── password_analyzer.py        # Shannon entropy + crack time + pattern analysis
│   │   ├── steganography.py            # LSB image steganography + AES site-lock
│   │   ├── investigator.py             # Unknown cipher detection engine
│   │   └── vault.py                    # AES-256-CBC time-locked file vault (.cvault)
│   └── utils/
│       └── ai_confidence_engine.py     # Gemini AI evaluation layer
│
└── frontend/
    ├── index.html                      # HTML entry point
    ├── package.json                    # Node dependencies
    ├── vite.config.ts                  # Vite configuration
    ├── tailwind.config.js              # TailwindCSS configuration
    ├── tsconfig.json                   # TypeScript configuration
    └── src/
        ├── main.tsx                    # React app entry point
        ├── App.tsx                     # Router setup
        ├── index.css                   # Global CSS / design tokens
        ├── App.css                     # App-level styles
        ├── pages/
        │   ├── LandingPage.tsx         # Home / marketing page
        │   ├── Dashboard.tsx           # Main navigation hub
        │   ├── CryptoLab.tsx           # Tabbed crypto lab host (12 modules)
        │   ├── InvestigationLab.tsx    # Unknown cipher investigation tool
        │   ├── CryptoVault.tsx         # Time-locked file vault UI (54,948 bytes)
        │   ├── SystemValidation.tsx    # System health / API status checker
        │   └── modules/
        │       ├── CaesarModule.tsx
        │       ├── FrequencyModule.tsx
        │       ├── PlayfairModule.tsx
        │       ├── HillModule.tsx
        │       ├── RSAModule.tsx
        │       ├── HashModule.tsx
        │       ├── DHModule.tsx
        │       ├── VigenereModule.tsx
        │       ├── ChaosModule.tsx
        │       ├── SecretSharingModule.tsx
        │       ├── PasswordModule.tsx
        │       └── SteganographyModule.tsx
        └── components/
            ├── layout/                 # Layout components (navbar, sidebar, etc.)
            └── ui/                     # Reusable UI primitives
```

---

## 5. Backend — Modules & API

### 5.1 Caesar Cipher
**File:** `backend/modules/caesar.py`

The Caesar cipher is the simplest substitution cipher — each letter is shifted by a fixed number of positions in the alphabet.

**Decryption formula:**
```
P[i] = (C[i] - shift) mod 26
```

**Key functions:**
- `decrypt(ciphertext, shift)` — Decrypts with a given shift (preserves case and non-alpha characters).
- `brute_force(ciphertext)` — Returns all 26 shift candidates.
- `brute_force_ranked(ciphertext)` — Scores each plaintext by common English word matches, sorts by fitness, then optionally passes top 5 to the AI confidence engine for re-ranking.
- `score_text(text)` — Scores a text by counting common English words from a 20-word set.

**Attack type:** Exhaustive key search — O(26·n) complexity.

---

### 5.2 Frequency Analysis
**File:** `backend/modules/frequency.py`

Analyzes the letter frequency distribution of a ciphertext and compares it to the expected English frequency distribution to identify likely Caesar shifts.

**Key functions:**
- `analyze_frequency(text)` — Returns full A-Z frequency histogram, sorted results, best shift, chi-squared score, chi-squared drop ratio, and decrypted Caesar plaintext.
- `chi_squared(text)` — Computes Chi-squared statistic measuring deviation from English letter frequency.
- `detect_caesar_shift(text)` — Returns the single best shift based on minimum chi-squared score.

**Mathematical basis:**
- Chi-squared statistic: `χ² = Σ (Observed - Expected)² / Expected`
- Expected English letter frequencies are built-in (standard reference distribution).

---

### 5.3 Playfair Cipher
**File:** `backend/modules/playfair.py`

A digraph substitution cipher using a 5×5 key square. Encrypts pairs of letters (digraphs) according to their relative positions in the key square.

**Key function:**
- `simulate_playfair(text, key, mode)` — Encrypts or decrypts text using a keyword-derived 5×5 Polybius square. Returns ciphertext/plaintext and the key square for educational visualization.

**Rules implemented:**
1. If both letters are in the same row → shift right (encrypt) / shift left (decrypt).
2. If both letters are in the same column → shift down (encrypt) / shift up (decrypt).
3. Otherwise → rectangle swap.

---

### 5.4 Hill Cipher
**File:** `backend/modules/hill.py`

A polygraphic substitution cipher using linear algebra over Z₂₆.

**Encryption:** `C = K × P (mod 26)`  
**Decryption:** `P = K⁻¹ × C (mod 26)` where K⁻¹ is the modular matrix inverse.

**Key functions:**
- `hill_encrypt(text, key_matrix)` — Encrypts text using an n×n key matrix. Pads with 'X' if needed.
- `hill_decrypt(text, key_matrix)` — Decrypts using the modular inverse of the key matrix.
- `hill_known_plaintext_attack(plaintext, ciphertext, n)` — Recovers the n×n key matrix K given known plaintext–ciphertext pairs:
  ```
  K = C × P⁻¹ (mod 26)
  ```
  Returns K, P, C, P_inv matrices and verification status.
- `mod_inverse_matrix(matrix, mod)` — Uses SymPy to compute modular matrix inverse.

**Dependencies:** NumPy (matrix multiplication), SymPy (`Matrix.inv_mod`).

---

### 5.5 RSA Attack Simulator
**File:** `backend/modules/rsa_attack.py`

Demonstrates the factorization vulnerability of weak RSA keys.

**Key functions:**
- `generate_weak_rsa(bits)` — Generates an intentionally weak RSA key pair with small prime factors (max 128 bits). Returns p, q, n, e, d, public_key, private_key. Public exponent is fixed at e = 65537.
- `pollards_rho(n)` — Implements Pollard's ρ algorithm for integer factorization. Tries multiple starting values (x0 ∈ {2,3,5,7,11}) and polynomial constants (c ∈ {1,2,3,5,7}).
- `factorize_n(n)` — Full factorization pipeline: tries small primes → Pollard's rho → trial division fallback (limit: 10M).
- `simulate_rsa_attack(n, e)` — Given public key (n, e), recovers private key d by factoring n and computing φ(n) = (p-1)(q-1), then d = e⁻¹ mod φ(n).

**Complexity:** O(n^(1/4)) via Pollard's rho for small keys.

**Security lesson:** RSA is only secure when n ≥ 2048 bits with properly chosen primes.

---

### 5.6 Hash Attack Engine
**File:** `backend/modules/hash.py`

Simulates password cracking against MD5, SHA-1, and SHA-256 hashes.

**Key functions:**
- `hash_attack(target_hash, hash_type, dictionary)` — Pure dictionary attack. Iterates through the wordlist and compares hashes.
- `hash_attack_rule_based(target_hash, hash_type, dictionary)` — Applies a mutation engine to each word before hashing.
- `generate_mutations(word)` — Generates realistic password variants:
  - Case variants (lower, upper, capitalize)
  - Leet-speak substitutions (`a→@`, `e→3`, `i→1`, `o→0`, `s→$`, `t→7`, `l→1`)
  - Common suffixes: `1`, `!`, `123`, `@`, years (2020–2024), etc.
  - Common prefixes: `!`, `1`, `the`, `my`, `123`, etc.
  - Doubled words (`passwordpassword`)
- `generate_hash(text, hash_type)` — Generates a hash for demo purposes.

**Built-in wordlist:** ~200 common passwords (RockYou-derived, names, keyboard walks, tech terms, years).

**GPU crack speeds modeled:**
- MD5: 60 billion/s
- SHA-1: 22 billion/s
- SHA-256: 9 billion/s
- bcrypt: 100K/s (intentionally slow)

---

### 5.7 Diffie-Hellman Key Exchange
**File:** `backend/modules/dh.py`

Simulates the Diffie-Hellman key exchange protocol and a Man-in-the-Middle (MITM) attack.

**Protocol:**
1. Public parameters: prime p, generator g
2. Alice chooses private a, computes A = g^a mod p
3. Bob chooses private b, computes B = g^b mod p
4. Shared secret: Alice computes B^a mod p; Bob computes A^b mod p → same result.

**MITM simulation:**
- Eve intercepts with her own private key e = 4
- Eve computes E = g^e mod p
- Eve sends E to both Alice and Bob
- Eve now shares separate secrets with both parties

**Function:** `dh_exchange(p, g, a, b)` — Returns both normal and MITM exchange results.

---

### 5.8 Vigenère Cipher Lab
**File:** `backend/modules/vigenere.py`

Full cryptanalysis pipeline for the Vigenère polyalphabetic substitution cipher.

**Functions:**
- `vigenere_encrypt(text, key)` — Encrypts using repeating keyword shifts.
- `vigenere_decrypt(text, key)` — Decrypts by reversing keyword shifts.
- `kasiski_examination(ciphertext)` — Finds repeated trigrams/tetragrams, calculates distances, identifies GCD factors to estimate key length. Returns top repeated sequences and key length candidates.
- `estimate_key_length(ciphertext)` — Uses Index of Coincidence (IoC) analysis across column splits (key lengths 2–16) and Friedman's estimation formula:
  ```
  K ≈ (0.065 - 0.038) / (IC_text - 0.038)
  ```
- `break_vigenere(ciphertext, key_length)` — Breaks ciphertext into columns, performs chi-squared shift analysis per column (top N candidates per column, N depends on key length to limit combinatorics), then scores full plaintext with bigram + common-word fitness.
- `full_vigenere_analysis(ciphertext)` — Complete pipeline: Kasiski → IC estimation → multi-candidate key recovery → dictionary attack fallback (common keys: LEMON, SECRET, CIPHER, etc.) → AI evaluation → confidence/warning.
- `score_fitness(text)` — Bigram scoring + common-word bonus + chi-squared penalty. Used for plaintext ranking.
- `compute_ic(text)` — Index of Coincidence: `IC = Σ f(f-1) / n(n-1)`. English ≈ 0.065, random ≈ 0.038.

---

### 5.9 Chaos Theory Cipher
**File:** `backend/modules/chaos_cipher.py`

A stream cipher based on the **Lorenz attractor** — a chaotic dynamical system whose trajectories are extremely sensitive to initial conditions (the butterfly effect).

**Lorenz ODEs:**
```
dx/dt = σ(y - x)
dy/dt = x(ρ - z) - y
dz/dt = xy - βz
```
Default parameters: σ=10, ρ=28, β=8/3 (classical chaotic regime).

**Implementation:**
- `_rk4_step(state, dt, sigma, rho, beta)` — Fourth-order Runge-Kutta integrator step (dt=0.01).
- `generate_lorenz_orbit(...)` — Integrates 5000 steps, discards first 1000 (transient/warm-up), returns 4000 orbit points as (x,y,z) for 3D visualization.
- `_generate_keystream(length, ...)` — Warms up 2000 steps, then maps x-values from (−30, 30) → 0–255 as keystream bytes.
- `chaos_encrypt(plaintext, ...)` — Generates keystream of same length as plaintext, XORs bytes: `cipher[i] = plain[i] XOR key[i]`.
- `chaos_decrypt(ciphertext_hex, ...)` — Identical to encrypt (XOR is its own inverse with the same parameters).
- `chaos_sensitivity_demo(plaintext, ...)` — Encrypts with x0 and x0 + 1e-10, compares resulting ciphertexts byte-by-byte to demonstrate the butterfly effect. Returns diff percentage.

**Key insight:** Two parties with the same (σ, ρ, β, x0, y0, z0) can generate identical keystreams. A difference of 10⁻¹⁰ in any parameter produces completely different ciphertext.

---

### 5.10 Shamir's Secret Sharing
**File:** `backend/modules/secret_sharing.py`

Implements Shamir's (k, n) threshold secret sharing scheme — a cryptographic technique for splitting a secret into n shares such that any k shares reconstruct the original, but any k-1 shares reveal absolutely nothing.

**Mathematical basis:** Polynomial secret sharing over GF(p) where p = 257 (prime > 255).

**Scheme:**
1. Choose random polynomial of degree k-1 with constant term = secret:
   ```
   f(x) = S + a₁x + a₂x² + ... + aₖ₋₁xᵏ⁻¹  (mod 257)
   ```
2. Share i = (i, f(i)) given to participant i.
3. Reconstruct using Lagrange interpolation:
   ```
   S = f(0) = Σ yᵢ × ∏(0 - xⱼ)/(xᵢ - xⱼ)  (mod 257)
   ```

**Functions:**
- `split_secret(secret, k, n)` — Splits each UTF-8 byte of the secret independently. Returns n share objects plus a 32-pixel visual demo array.
- `reconstruct_secret(shares_data, secret_length)` — Reconstructs each byte via Lagrange interpolation.
- `demo_insufficient_shares(secret, k, n)` — Shows that k-1 shares produce garbage (proof of information-theoretic security).
- `_mod_inverse(a, p)` — Extended Euclidean algorithm for modular inverse.
- `_lagrange_interpolate(shares, p)` — Core Lagrange reconstruction.

**Constraints:** 2 ≤ k ≤ n ≤ 10, secret max 200 characters.

---

### 5.11 Password Strength Analyzer
**File:** `backend/modules/password_analyzer.py`

Evaluates password security using information theory, character pool analysis, pattern recognition, and real-world crack time estimates.

**Mathematical models:**
- **Pool entropy:** `H_pool = log₂(pool_size^length)` — theoretical maximum assuming uniform distribution over character pool.
- **Shannon entropy:** `H = -Σ p(x) log₂ p(x)` — actual entropy based on character frequency distribution.
- **Crack time:** `T = pool_size^length / guesses_per_second`

**Scoring system (0–100):**
- Pool entropy score: up to 60 points
- Shannon entropy bonus: up to 20 points
- Length bonus: up to 20 points (for length > 6)
- Pattern penalties: −8 per detected pattern, −40 per personal context match
- Hard cap of 35 if personal context detected

**Grade scale:** Critically Weak (< 20) → Weak (< 40) → Fair (< 60) → Strong (< 80) → Very Strong (≥ 80)

**Pattern detection:** Common words, keyboard walks (qwerty, asdfgh, etc.), sequential digits/letters, year-at-end, CapWordNumber, single-symbol-at-end, and personal context strings.

**Character pools:** lowercase (26), uppercase (26), digits (10), symbols (32), space (1).

**GPU crack speeds modeled:** MD5 (60B/s), SHA-1 (22B/s), SHA-256 (9B/s), bcrypt (100K/s).

---

### 5.12 Image Steganography
**File:** `backend/modules/steganography.py`

Hides secret text messages inside PNG images using Least Significant Bit (LSB) substitution. Adds an AES encryption layer (site-lock) so only images encoded on this platform can be decoded.

**Encoding process (`encode_lsb`):**
1. Open image, convert to RGB.
2. AES-encrypt the message using Fernet (AES-128-CBC in Fernet's scheme) with a site-specific key.
3. Build payload: `[4-byte length prefix][encrypted ciphertext][6-byte end marker (0x00DEADFFCB00)]`
4. Convert payload bytes to a bit string.
5. Embed one bit per RGB channel (R, G, B) of each pixel by modifying the LSB: `channel = (channel & ~1) | bit`
6. Save as PNG (lossless — required to preserve LSBs).

**Decoding process (`decode_lsb`):**
1. Extract LSBs from all RGB channels sequentially.
2. Read 4-byte length prefix.
3. Extract ciphertext of that length.
4. Decrypt with Fernet and verify site signature (`CBRK::V1::`).

**Site-lock:** The site secret key `CBRK_SiteLock_v1_AES_Key_Secure!=` is embedded in the server. Images encoded elsewhere will fail decryption. Cross-platform decoded images show only "random garbage."

**Capacity:** `max_bytes = width × height × 3 / 8` (one bit per channel).

---

### 5.13 Investigation Lab (Cipher Detector)
**File:** `backend/modules/investigator.py`

A full statistical analysis pipeline that automatically detects which cipher family was likely used to produce a given ciphertext.

**Pipeline (5 phases):**
1. **Preliminary metrics:** Length, unique letter count, Shannon entropy, Index of Coincidence, repeated bigrams/trigrams.
2. **Statistical analysis:** Full frequency histogram, chi-squared score, best Caesar shift (via `frequency.py`).
3. **Cipher scoring:** Uses a multi-factor scoring model mapping IC, chi-squared, chi-drop, length, entropy, and unique-count to scores for each cipher family.
4. **Attack recommendation:** Maps top cipher to a specific attack strategy with complexity and success rate.
5. **Auto-attack:** If Caesar or monoalphabetic score ≥ 45%, automatically runs brute-force and returns best candidate.

**Cipher families scored:**
| Cipher | Key IC indicator | Other signals |
|---|---|---|
| Caesar | IC ≥ 0.055, low chi-squared | Strong chi-drop |
| Monoalphabetic | IC ≥ 0.050 | Not a Caesar-level chi drop |
| Playfair | 0.035 < IC < 0.060 | Even-length ciphertext bonus |
| Hill | 0.038 < IC < 0.065, length ≥ 4 | Mid-range IC |
| Vigenère | IC < 0.052 | Near-random IC |
| Unknown | Default / insufficient signal | - |

Scores are normalized to sum to 100%.

---

### 5.14 CryptoVault
**File:** `backend/modules/vault.py`

A time-locked encrypted file container. Files are encrypted with AES-256-CBC and can only be decrypted after a specified Unix timestamp (and optionally expire after another timestamp).

**Encryption process (`pack_cvault`):**
1. Compute SHA-256 hash of original file (integrity check).
2. Generate 32-byte random salt and 16-byte random IV.
3. Derive AES-256 key using PBKDF2-HMAC-SHA256:
   ```
   key = PBKDF2(password, salt, iterations=310,000, dklen=32)
   ```
   (310,000 iterations = NIST-recommended minimum for SHA-256)
4. Encrypt with AES-256-CBC + PKCS7 padding.
5. Base64-encode ciphertext for portable JSON transport.
6. Return `.cvault` JSON structure with metadata.

**`.cvault` format:**
```json
{
  "header": "CVAULT_V1",
  "metadata": {
    "filename": "example.pdf",
    "unlock_timestamp": 1750000000,
    "close_timestamp": null,
    "original_sha256": "<hex>",
    "pbkdf2_salt": "<hex>",
    "pbkdf2_iterations": 310000,
    "aes_key_bits": 256,
    "aes_mode": "CBC",
    "aes_iv": "<hex>"
  },
  "payload": "<base64-encoded ciphertext>"
}
```

**Client-side decryption:** The frontend (CryptoVault.tsx) checks the system clock against `unlock_timestamp` / `close_timestamp`, derives the key using CryptoJS PBKDF2, and decrypts client-side — **the raw AES key is NEVER sent to or stored on the server**.

**Password requirement:** Minimum 6 characters.

---

### 5.15 AI Confidence Engine
**File:** `backend/utils/ai_confidence_engine.py`

An optional evaluation layer that uses the **Google Gemini API** to re-rank cryptanalysis candidates based on linguistic coherence.

**Current status:** AI evaluation is **disabled** (`AI_AVAILABLE = False`). The engine falls back to local algorithm scoring.

**When enabled:**
- Sends top-5 candidates (plaintext + local fitness score) to Gemini.
- Gemini evaluates linguistic coherence, context, mathematical validity.
- Returns `best_candidate_index`, `ai_confidence_score` (0–100), and `reasoning`.
- Blended confidence: `70% local score + 30% AI score`.

**Used by:** Caesar, Frequency, Hill, Vigenère modules.

---

## 6. Frontend — Pages & Components

### Pages

| Page | File | Description |
|---|---|---|
| Landing Page | `LandingPage.tsx` | Hero section, features overview, CTA buttons |
| Dashboard | `Dashboard.tsx` | Navigation hub to all tools |
| Crypto Lab | `CryptoLab.tsx` | Tabbed host for all 12 cipher modules |
| Investigation Lab | `InvestigationLab.tsx` | Unknown cipher analysis tool (33K bytes) |
| CryptoVault | `CryptoVault.tsx` | Time-locked file encryption/decryption UI (55K bytes — the largest file) |
| System Validation | `SystemValidation.tsx` | API health checker and system status dashboard |

### Module Components (inside CryptoLab)

| Module | File | Key Features |
|---|---|---|
| Caesar | `CaesarModule.tsx` | Input ciphertext, run brute-force, view ranked results, AI reasoning |
| Frequency | `FrequencyModule.tsx` | Letter frequency histogram, chi-squared score, best shift |
| Playfair | `PlayfairModule.tsx` | Key square visualization, encrypt/decrypt simulation |
| Hill | `HillModule.tsx` | Matrix input, known-plaintext attack, matrix math display |
| RSA | `RSAModule.tsx` | Weak key generation, factorization attack, private key recovery |
| Hash | `HashModule.tsx` | Hash generation, dictionary attack, rule-based attack, custom wordlist |
| DH | `DHModule.tsx` | Key exchange simulation, MITM attack visualization |
| Vigenère | `VigenereModule.tsx` | Kasiski/IC analysis, key recovery, confidence scoring |
| Chaos | `ChaosModule.tsx` | 3D Lorenz attractor (Three.js), encrypt/decrypt, butterfly effect demo |
| Secret Sharing | `SecretSharingModule.tsx` | Split/reconstruct secrets, visual share display, threshold demo |
| Password | `PasswordModule.tsx` | Real-time strength meter, crack times, entropy breakdown, suggestions |
| Steganography | `SteganographyModule.tsx` | Image upload, encode/decode LSB, download encoded image |

---

## 7. API Reference (All Endpoints)

Base URL: `http://localhost:5000`

| Method | Endpoint | Description | Key Parameters |
|---|---|---|---|
| GET | `/api/health` | Health check | — |
| POST | `/api/modules/caesar/brute-force` | Caesar brute force | `ciphertext` |
| POST | `/api/modules/frequency/analyze` | Frequency analysis | `text` |
| POST | `/api/modules/playfair/simulate` | Playfair encrypt/decrypt | `text`, `key`, `mode` |
| POST | `/api/modules/hill/encrypt` | Hill cipher encrypt | `text`, `key_matrix` |
| POST | `/api/modules/hill/attack` | Hill known-plaintext attack | `plaintext`, `ciphertext`, `n` |
| POST | `/api/modules/rsa/generate` | Generate weak RSA key | `bits` (max 128) |
| POST | `/api/modules/rsa/attack` | Pollard's rho factorization | `n`, `e` |
| POST | `/api/modules/hash/generate` | Generate hash | `text`, `hash_type` |
| POST | `/api/modules/hash/attack` | Dictionary hash attack | `target_hash`, `hash_type`, `extra_words?` |
| POST | `/api/modules/hash/attack-rules` | Rule-based hash attack | `target_hash`, `hash_type`, `extra_words?` |
| POST | `/api/modules/dh/simulate` | DH exchange + MITM | `p`, `g`, `a`, `b` |
| POST | `/api/vigenere/analyze` | Full Vigenère cryptanalysis | `ciphertext` |
| POST | `/api/vigenere/encrypt` | Vigenère encrypt/decrypt | `text`, `key`, `mode` |
| POST | `/api/investigate` | Unknown cipher detection | `ciphertext` |
| POST | `/api/chaos/orbit` | Generate Lorenz orbit | `sigma`, `rho`, `beta`, `x0`, `y0`, `z0` |
| POST | `/api/chaos/encrypt` | Chaos stream cipher encrypt | `plaintext`, params |
| POST | `/api/chaos/decrypt` | Chaos stream cipher decrypt | `ciphertext_hex`, params |
| POST | `/api/chaos/sensitivity` | Butterfly effect demo | `plaintext`, params |
| POST | `/api/secret-sharing/split` | Split secret into shares | `secret`, `k`, `n` |
| POST | `/api/secret-sharing/reconstruct` | Reconstruct from shares | `shares`, `secret_length` |
| POST | `/api/secret-sharing/demo` | Show k-1 shares = nothing | `secret`, `k`, `n` |
| POST | `/api/password/analyze` | Full password analysis | `password`, `context?` |
| POST | `/api/stego/encode` | LSB encode message in image | `image` (base64), `text` |
| POST | `/api/stego/decode` | LSB decode image | `image` (base64) |
| POST | `/api/vault/pack` | Pack file into .cvault | `file` (multipart), `unlock_timestamp`, `password`, `close_timestamp?` |

---

## 8. Database

- **Type:** SQLite
- **File:** `backend/crypto.db` (auto-generated by SQLAlchemy on first run)
- **ORM:** Flask-SQLAlchemy
- **Configuration:**
  ```
  SQLALCHEMY_DATABASE_URI = sqlite:///crypto.db
  SQLALCHEMY_TRACK_MODIFICATIONS = False
  ```
- **Current usage:** Database is initialized but the current modules do not define specific models for persistent storage. It is set up for future feature expansion (e.g., storing analysis history, user sessions, vault records).

---

## 9. Security Design Decisions

| Decision | Rationale |
|---|---|
| AES-256-CBC for vault encryption | Industry-standard symmetric encryption with 256-bit key strength |
| PBKDF2-HMAC-SHA256 with 310,000 iterations | NIST-recommended minimum; makes brute-force attacks computationally expensive |
| Random 32-byte salt + 16-byte IV per vault | Prevents rainbow table attacks and ensures IV is unique per encryption |
| Raw AES key never stored or transmitted | Key is derived on-the-fly from password; even server compromise doesn't reveal keys |
| Client-side vault decryption (CryptoJS) | Zero-knowledge design — server cannot decrypt the vault payload |
| SHA-256 integrity check embedded in .cvault | Detects tampering or corruption of encrypted payload |
| Fernet site-lock for steganography | Prevents cross-site decoding; only CryptoBreak-encoded images can be decoded |
| RSA demo capped at 128 bits | Prevents server overload; demonstrates vulnerability without real security risk |
| Max 500 chars for chaos cipher | Server resource protection |
| Max 200 chars for Shamir's secret | Limits computation while covering all practical demo cases |

---

## 10. Mathematical Concepts Covered

| Concept | Module | Mathematical Foundation |
|---|---|---|
| Modular arithmetic | Caesar, Vigenère, Hill | Z₂₆ integer arithmetic |
| Linear algebra mod 26 | Hill Cipher | Matrix operations, modular inverse |
| Chi-squared statistics | Frequency, Vigenère, Investigator | Statistical hypothesis testing |
| Index of Coincidence | Vigenère, Investigator | Probability theory: IC = Σf(f-1)/n(n-1) |
| Lagrange interpolation | Shamir's Secret Sharing | Polynomial evaluation over finite fields |
| Modular exponentiation | RSA, Diffie-Hellman | Number theory, Euler's theorem |
| Integer factorization | RSA Attack | Pollard's ρ algorithm, O(n^(1/4)) |
| Ordinary Differential Equations | Chaos Cipher | Lorenz system (chaotic attractor) |
| Runge-Kutta integration | Chaos Cipher | RK4 numerical integration |
| Shannon entropy | Password Analyzer, Investigator | Information theory: H = -Σ p log₂ p |
| Least Significant Bit encoding | Steganography | Bitwise operations on pixel data |
| PBKDF2 key derivation | Vault | Cryptographic hash-based KDF |
| AES-CBC encryption | Vault, Steganography | Block cipher with chaining |
| Kasiski examination | Vigenère | GCD analysis of repeated trigram distances |
| Friedman's test | Vigenère | IC-based key length estimation |
| Bigram / N-gram fitness | Vigenère, Investigator | Computational linguistics scoring |

---

## 11. Setup & Running the Project

### Backend Setup
```powershell
# Navigate to backend
cd c:\Users\yashw\Desktop\cryptopr\backend

# Create virtual environment
python -m venv venv

# Activate virtual environment (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install flask flask-cors flask-sqlalchemy pycryptodome cryptography pillow numpy sympy python-dotenv

# (Optional) Install Google Generative AI for AI features
pip install google-generativeai

# Set up environment (create .env if not present)
# Add: GEMINI_API_KEY=your_key_here

# Run the Flask server
python app.py
# Server runs on: http://localhost:5000
```

### Frontend Setup
```powershell
# Navigate to frontend
cd c:\Users\yashw\Desktop\cryptopr\frontend

# Install Node dependencies
npm install

# Run the development server
npm run dev
# Frontend runs on: http://localhost:5173 (default Vite port)

# Build for production
npm run build
```

### Environment Variables
```env
# backend/.env
GEMINI_API_KEY=your_gemini_api_key_here
```

---

## 12. Dependencies

### Python Backend Dependencies
```
flask
flask-cors
flask-sqlalchemy
pycryptodome          # AES, RSA utilities
cryptography          # Fernet (steganography AES)
Pillow                # Image processing
numpy                 # Matrix operations (Hill cipher)
sympy                 # Modular matrix inverse (Hill cipher)
python-dotenv         # .env loading
google-generativeai   # (optional) Gemini AI
```

### Node.js Frontend Dependencies
```json
{
  "dependencies": {
    "@types/crypto-js": "^4.2.2",
    "@types/three": "^0.184.1",
    "axios": "^1.16.1",
    "clsx": "^2.1.1",
    "crypto-js": "^4.2.0",
    "framer-motion": "^12.40.0",
    "lucide-react": "^1.17.0",
    "react": "^19.2.6",
    "react-dom": "^19.2.6",
    "react-router-dom": "^7.16.0",
    "recharts": "^3.8.1",
    "tailwind-merge": "^3.6.0",
    "three": "^0.184.0"
  },
  "devDependencies": {
    "typescript": "~6.0.2",
    "vite": "^8.0.12",
    "tailwindcss": "^3.4.19",
    "autoprefixer": "^10.5.0",
    "postcss": "^8.5.15",
    "@vitejs/plugin-react": "^6.0.1",
    "eslint": "^10.3.0",
    "typescript-eslint": "^8.59.2"
  }
}
```

---

## Summary Table — Feature Coverage

| # | Feature | Backend Module | Frontend Module | API Endpoints |
|---|---|---|---|---|
| 1 | Caesar Cipher Attack | `caesar.py` | `CaesarModule.tsx` | 1 |
| 2 | Frequency Analysis | `frequency.py` | `FrequencyModule.tsx` | 1 |
| 3 | Playfair Cipher | `playfair.py` | `PlayfairModule.tsx` | 1 |
| 4 | Hill Cipher (KPA) | `hill.py` | `HillModule.tsx` | 2 |
| 5 | RSA Attack | `rsa_attack.py` | `RSAModule.tsx` | 2 |
| 6 | Hash Cracking | `hash.py` | `HashModule.tsx` | 3 |
| 7 | Diffie-Hellman + MITM | `dh.py` | `DHModule.tsx` | 1 |
| 8 | Vigenère Cryptanalysis | `vigenere.py` | `VigenereModule.tsx` | 2 |
| 9 | Chaos Theory Cipher | `chaos_cipher.py` | `ChaosModule.tsx` | 4 |
| 10 | Shamir's Secret Sharing | `secret_sharing.py` | `SecretSharingModule.tsx` | 3 |
| 11 | Password Analyzer | `password_analyzer.py` | `PasswordModule.tsx` | 1 |
| 12 | Image Steganography | `steganography.py` | `SteganographyModule.tsx` | 2 |
| 13 | Cipher Investigator | `investigator.py` | `InvestigationLab.tsx` | 1 |
| 14 | Time-locked Vault | `vault.py` | `CryptoVault.tsx` | 1 |
| 15 | AI Confidence Layer | `ai_confidence_engine.py` | — (backend-only) | — |

**Total API Endpoints: 25**  
**Total Backend Modules: 15**  
**Total Frontend Pages: 6**  
**Total Frontend Module Components: 12**

---

*CryptoBreak - Full-Stack Cryptography Education & Analysis Platform*
