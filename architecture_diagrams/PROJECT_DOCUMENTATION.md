# CryptoBreak — Project Documentation

> **Full project documentation including Abstract, Problem Statement, Objectives, Methodology, Architecture Diagrams, Flowcharts, Tools & Techniques, Innovative Components, and Conclusion.**

---

## 1. Abstract

CryptoBreak is a full-stack, browser-based **cryptographic analysis and education platform** that enables users to encrypt, decrypt, attack, and investigate classical and modern ciphers in real time. The platform combines a Python (Flask) backend with a React/TypeScript frontend to deliver an interactive experience spanning 12 cryptographic modules — from historical substitution ciphers (Caesar, Vigenère, Playfair, Hill) to modern asymmetric systems (RSA, Diffie-Hellman), hash functions, steganography, and advanced tools like Shamir's Secret Sharing and a Chaos Cipher.

A key feature is the **Unknown Cipher Investigation Lab** — an intelligent multi-phase cryptanalysis pipeline that automatically identifies the cipher family of an unknown ciphertext using statistical signals (Index of Coincidence, entropy, chi-squared, Kasiski test, Friedman test), then automatically executes the most suitable attack. The system also includes a **CryptoVault** (time-locked encrypted archive) and a **Password Strength Analyzer**.

---

## 2. Problem Statement

Classical and modern cryptographic concepts are often taught through passive textbooks and static examples, making it difficult for students and security professionals to develop practical intuition. Existing online tools are fragmented — each tool handles only one cipher, offers no automated cryptanalysis, and provides no visual feedback or reasoning about *why* a particular cipher was detected or cracked.

**The problem:**
- No single unified platform exists that supports **encryption + decryption + cryptanalysis** for a broad spectrum of classical ciphers.
- Cipher identification from unknown ciphertext requires expert knowledge of statistical tests (IoC, chi², Kasiski), which are inaccessible to learners without a unified tool.
- Modern security concepts (RSA attacks, hash cracking, steganography) are difficult to experiment with without a hands-on lab environment.

**CryptoBreak solves this** by providing a unified, interactive, visually rich platform where users can encrypt, attack, and investigate — all in one place, with real-time statistical reasoning.

---

## 3. Objectives

| # | Objective |
|---|-----------|
| 1 | Implement **12 cryptographic modules** covering classical (Caesar, Vigenère, Playfair, Hill, Monoalphabetic) and modern (RSA, DH, SHA/MD5/bcrypt, AES) techniques |
| 2 | Build a **brute-force and statistical attack engine** for each supported cipher |
| 3 | Develop an **Unknown Cipher Investigation Lab** with automated 5-phase cryptanalysis pipeline |
| 4 | Implement **frequency analysis, Index of Coincidence, chi-squared, and Kasiski test** for cipher classification |
| 5 | Add **transposition cipher detection** (Rail Fence / Columnar Transposition) |
| 6 | Build a **CryptoVault** with internet-time-locked encryption using Binance API for tamper-proof timestamps |
| 7 | Implement **image steganography** (LSB encoding/decoding) |
| 8 | Provide a **Password Strength Analyzer** with entropy calculation and breach-pattern detection |
| 9 | Build **Shamir's Secret Sharing** module for threshold-based secret distribution |
| 10 | Deliver a **premium, animated UI** with glassmorphism aesthetics, real-time attack logs, forensic reports, and interactive charts |

---

## 4. Methodology

### 4.1 Overall Approach

The project follows a **modular layered architecture**:

```
User Browser  →  React Frontend (Vite + TypeScript)
                      ↓ REST API calls (axios)
              Flask Backend (Python)
                      ↓ Module dispatch
              Cryptographic Engine Layer
                      ↓
              Database (SQLAlchemy + SQLite)
```

### 4.2 Development Phases

**Phase 1 — Foundation**
- Set up Vite + React + TypeScript frontend
- Set up Flask + SQLAlchemy backend
- Define REST API contract
- Implement base UI design system (glassmorphism, CSS variables, animations)

**Phase 2 — Classical Cipher Modules**
- Caesar: brute force with chi-squared scoring across all 26 shifts
- Vigenère: Kasiski test + Index of Coincidence + column frequency analysis
- Playfair: digraph substitution encrypt/decrypt
- Hill: matrix-based encryption + known-plaintext attack
- Monoalphabetic: frequency map attack (cipher rank → English rank substitution)

**Phase 3 — Modern Security Modules**
- RSA: key generation (Miller-Rabin primality), Fermat factorization attack
- Diffie-Hellman: shared secret simulation with discrete log visualization
- Hash: MD5 / SHA-1 / SHA-256 / SHA-512 / bcrypt generation + dictionary/brute-force attack
- Steganography: PIL-based LSB image encoding/decoding

**Phase 4 — Advanced Features**
- Shamir's Secret Sharing: threshold (k-of-n) scheme using polynomial interpolation
- Chaos Cipher: logistic map based pseudorandom key generation
- Password Analyzer: entropy bits, pattern detection (sequential, repeated, common passwords)
- CryptoVault: AES-CBC encrypted file archive with internet time-locking (Binance API)

**Phase 5 — Investigation Lab**
- Multi-phase cipher detection engine (investigator.py)
- Statistical signals: entropy, IoC, chi², chi-drop ratio, Friedman key estimate, Kasiski trigrams
- Chi-shift heatmap visualization (all 26 shifts)
- Signal Banner (5-cipher quick overview)
- Transposition cipher scoring
- Auto-attack execution for Caesar, Vigenère, and Monoalphabetic
- Forensic Report generation

---

## 5. System Architecture Diagram

```mermaid
graph TB
    subgraph USER["User Browser"]
        LP[Landing Page]
        DB[Dashboard]
        CL[Crypto Lab]
        IL[Investigation Lab]
        CV[CryptoVault]
        SV[System Validation]
    end

    subgraph FRONTEND["React Frontend — Vite + TypeScript"]
        Router[React Router v6]
        Layout[Dashboard Layout]
        Modules["12 Cipher Modules"]
        UI["UI Components — AttackLog · ConfidenceBar · ChiHeatmap · SignalBanner · ForensicReport"]
        State["useState / useCallback / useRef"]
    end

    subgraph API["REST API Layer — Flask + CORS"]
        Health["GET /api/health"]
        CaesarAPI["POST /api/modules/caesar/brute-force"]
        VigAPI["POST /api/vigenere/analyze"]
        RSAAPI["POST /api/modules/rsa/*"]
        HashAPI["POST /api/modules/hash/*"]
        StegoAPI["POST /api/stego/*"]
        VaultAPI["POST /api/vault/*"]
        InvestAPI["POST /api/investigate"]
        FreqAPI["POST /api/frequency/*"]
        HillAPI["POST /api/modules/hill/*"]
        DHAPI["POST /api/modules/dh/*"]
        SSAPI["POST /api/secret-sharing/*"]
        PassAPI["POST /api/password/*"]
        ChaosAPI["POST /api/chaos/*"]
    end

    subgraph ENGINE["Cryptographic Engine — Python Modules"]
        Caesar["caesar.py — brute_force_ranked"]
        Vig["vigenere.py — Kasiski + IC + ColFreq"]
        RSA["rsa_attack.py — Fermat factorization"]
        Hash["hash.py — MD5/SHA/bcrypt"]
        Stego["steganography.py — PIL LSB encode/decode"]
        Inv["investigator.py — 5-phase cipher detection"]
        Vault["vault.py — AES-CBC time-lock"]
        Pass["password_analyzer.py — entropy + patterns"]
        SS["secret_sharing.py — Shamir polynomial"]
        Chaos["chaos_cipher.py — logistic map key"]
        DH["dh.py — DH simulation"]
    end

    subgraph DB_LAYER["Data Layer"]
        SQLite["SQLite DB — crypto.db"]
        ENV[".env file — GEMINI_API_KEY"]
        PIL["Pillow — Image Processing"]
        Binance["Binance API — Internet Time Source"]
    end

    USER --> FRONTEND
    FRONTEND -- "axios HTTP" --> API
    API --> ENGINE
    ENGINE --> DB_LAYER
```

---

## 6. Module Architecture

```mermaid
graph LR
    subgraph CLASSICAL["Classical Ciphers"]
        C1["Caesar Cipher — Shift 0-25"]
        C2["Vigenere Cipher — Polyalphabetic"]
        C3["Playfair Cipher — Digraph 5x5 grid"]
        C4["Hill Cipher — Matrix nxn"]
        C5["Monoalphabetic — Freq Map Attack"]
    end

    subgraph MODERN["Modern Cryptography"]
        M1["RSA — Public Key + Fermat Attack"]
        M2["Diffie-Hellman — Key Exchange Sim"]
        M3["Hash Functions — MD5/SHA/bcrypt + Attack"]
        M4["AES — CryptoVault backend"]
    end

    subgraph ADVANCED["Advanced Modules"]
        A1["Steganography — LSB Image Encoding"]
        A2["Shamir Secret Sharing — k-of-n threshold"]
        A3["Chaos Cipher — Logistic Map Key"]
        A4["Password Analyzer — Entropy + Patterns"]
    end

    subgraph ANALYSIS["Analysis Engine"]
        I1["Investigation Lab — 5-Phase Auto-detect"]
        I2["Frequency Analysis — Chi² + IoC"]
        I3["CryptoVault — Time-locked Archive"]
    end

    CLASSICAL --> ANALYSIS
    MODERN --> ANALYSIS
    ADVANCED --> ANALYSIS
```

---

## 7. Investigation Lab — 5-Phase Pipeline Flowchart

```mermaid
flowchart TD
    INPUT(["Unknown Ciphertext Input"])

    P1["Phase 1 - Preliminary Analysis
    Length + Unique letter count
    Shannon Entropy in bits
    Has letter J? = Playfair signal
    Even length? = Playfair/Hill signal"]

    P2["Phase 2 - Frequency Analysis
    Letter frequency histogram
    Chi² for all 26 shifts → heatmap
    Chi-drop ratio best/mean
    Index of Coincidence IoC
    Friedman key length estimate
    Kasiski test repeated trigrams
    Top bigrams with counts"]

    P3["Phase 3 - Cipher Scoring Engine
    Score each cipher 0 to 100:
    Caesar via chi-drop + abs chi
    Monoalphabetic via IoC + no shift
    Playfair via IC mid-range + even len + no J
    Hill via IC mid-range + block length
    Vigenere via low IoC + Kasiski hits
    Transposition via near-English IoC + raw chi
    Unknown if no cipher scored above 30%"]

    P4["Phase 4 - Attack Recommendation
    Select top cipher then
    Recommend attack method +
    Success rate + Complexity"]

    P5AUTO{"Auto-executable?"}

    P5A["Phase 5A - Caesar Auto-Attack
    brute_force_ranked()
    chi² sorted candidates"]

    P5B["Phase 5B - Vigenere Auto-Attack
    Kasiski + IC key length
    Column Caesar attack per position"]

    P5C["Phase 5C - Mono Auto-Attack
    Frequency rank mapping
    English substitution"]

    P5M["Phase 5M - Manual Required
    Link to CryptoLab module
    Playfair / Hill / Transposition"]

    OUT1(["Recovered Plaintext + Confidence"])
    OUT2(["Recommendation + Lab Link"])
    REPORT["Forensic Report Generation"]

    INPUT --> P1 --> P2 --> P3 --> P4 --> P5AUTO
    P5AUTO -- "Caesar >= 50%" --> P5A --> OUT1
    P5AUTO -- "Vigenere >= 35%" --> P5B --> OUT1
    P5AUTO -- "Mono >= 50%" --> P5C --> OUT1
    P5AUTO -- Otherwise --> P5M --> OUT2
    OUT1 --> REPORT
    OUT2 --> REPORT
```

---

## 8. Caesar Brute-Force Attack Flowchart

```mermaid
flowchart LR
    CT["Ciphertext Input"] --> LOOP["For shift = 0 to 25"]
    LOOP --> DECRYPT["Decrypt at shift s"]
    DECRYPT --> CHI["Compute Chi² vs English frequency"]
    CHI --> STORE["Store shift + plaintext + chi²"]
    STORE --> NEXT{"More shifts?"}
    NEXT -- Yes --> LOOP
    NEXT -- No --> SORT["Return all 26 results in order"]
    SORT --> DISPLAY["Display all 26 candidate shifts — User selects correct one"]
```

---

## 9. Vigenère Cryptanalysis Flowchart

```mermaid
flowchart TD
    VIN["Vigenere Ciphertext"] --> KASISKI["Kasiski Test
    Find repeated trigrams
    Compute GCD of spacings"]
    KASISKI --> KEYLEN["Key Length Candidates
    GCDs of trigram distances"]
    KEYLEN --> FRIEDMAN["Friedman Test
    IoC of n-spaced sequences
    Confirm key length k"]
    FRIEDMAN --> COLUMNS["Split into k column streams
    Column i = chars at positions i, i+k, i+2k..."]
    COLUMNS --> COLFREQ["Per-column Chi² attack
    Each column is Caesar-encrypted
    Find best shift per column"]
    COLFREQ --> RECONSTRUCT["Reconstruct key = k shifts"]
    RECONSTRUCT --> DECRYPT["Decrypt full ciphertext"]
    DECRYPT --> OUT["Recovered Plaintext + Confidence"]
```

---

## 10. CryptoVault — Time-Locked Encryption Flow

```mermaid
flowchart LR
    FILES["User Files"] --> PACK["Pack: AES-CBC Encrypt with time-lock metadata"]
    INTERNET["Binance API — internet timestamp"] --> PACK
    PACK --> VAULT["Encrypted .vault Archive
    Contains: salt + IV + unlock_time + AES ciphertext"]
    VAULT --> UNPACK{"Current time >= unlock_time?"}
    UNPACK -- YES --> DECRYPT["AES-CBC Decrypt → Files"]
    UNPACK -- NO --> BLOCKED["Vault Locked — Shows remaining time"]
```

---

## 11. Tools and Techniques Used

### 11.1 Frontend Stack

| Tool | Purpose |
|------|---------|
| **React 18** | Component-based UI framework |
| **TypeScript** | Static typing for reliability |
| **Vite** | Ultra-fast dev server + bundler |
| **Framer Motion** | Animations, transitions, spring physics |
| **Tailwind CSS** | Utility-first styling (custom cyber theme) |
| **React Router v6** | Client-side routing and navigation |
| **Axios** | HTTP REST API client |
| **Lucide React** | Icon system |

### 11.2 Backend Stack

| Tool | Purpose |
|------|---------|
| **Python 3.11** | Backend runtime |
| **Flask** | Lightweight REST API framework |
| **Flask-CORS** | Cross-origin API access |
| **Flask-SQLAlchemy** | ORM for SQLite |
| **SQLite** | Lightweight embedded database |
| **Pillow (PIL)** | Image processing for LSB steganography |
| **python-dotenv** | Environment variable management |
| **google-genai SDK** | Gemini AI integration (optional) |

### 11.3 Cryptographic Techniques

| Technique | Used In |
|-----------|---------|
| **Caesar Cipher (ROT-n)** | Caesar module + Investigation Lab |
| **Vigenère (polyalphabetic)** | Vigenère module + auto-attack |
| **Playfair (digraph sub)** | Playfair module |
| **Hill Cipher (matrix)** | Hill module + known-plaintext attack |
| **Monoalphabetic Substitution** | Frequency module |
| **RSA** | RSA module + Fermat factorization |
| **Diffie-Hellman** | DH module (key exchange simulation) |
| **AES-CBC** | CryptoVault encryption |
| **MD5 / SHA-1 / SHA-256 / SHA-512** | Hash module |
| **bcrypt** | Hash module (password hashing) |
| **Shamir's Secret Sharing** | Secret Sharing module |
| **Logistic Map (Chaos)** | Chaos Cipher module |
| **LSB Steganography** | Steganography module |
| **Rail Fence / Transposition** | Investigation Lab detection |

### 11.4 Statistical Analysis Methods

| Method | Description |
|--------|-------------|
| **Shannon Entropy** | Measures information density (bits) |
| **Index of Coincidence (IoC)** | English ≈ 0.065, Vigenère ≈ 0.042, Random ≈ 0.038 |
| **Chi-Squared (χ²)** | Goodness-of-fit vs English letter frequency |
| **Chi-Drop Ratio** | best_chi / mean_of_others — identifies single shift winner |
| **Kasiski Test** | GCD of repeated trigram spacings → key length |
| **Friedman Test** | IC-based key length estimate: (0.065−0.038)/(IC−0.038) |
| **Frequency Analysis** | Letter rank mapping for monoalphabetic attack |
| **Miller-Rabin Primality** | Used in RSA key generation |
| **Fermat Factorization** | RSA attack for close primes |

---

## 12. Innovative Components

### 12.1 Multi-Signal Cipher Detection Engine
Unlike simple rule-based classifiers, the Investigation Lab uses **5 independent statistical signals** combined into a weighted scoring system. Each cipher is scored 0–100 independently, with explicit reasoning for each signal — making the detection transparent and educational.

### 12.2 Chi-Shift Heatmap
A custom animated bar chart showing chi² scores for all 26 Caesar shifts simultaneously. A single tall green bar = Caesar. Flat bars = Vigenère/Random. This is a visual tool not found in any standard online cipher tool.

### 12.3 Transposition Cipher Detection (Novel)
Distinguishes transposition from substitution using a key insight: **transposition preserves the letter frequency distribution**, so the raw (shift-0) chi² of a transposition ciphertext will already be near-English, even without any shift decryption applied. This signal is not found in standard cryptanalysis tools.

### 12.4 Internet Time-Locked CryptoVault
Files are AES-CBC encrypted with an **unlock timestamp verified against Binance's public API** (a real-time market data source used as an internet clock). This prevents local clock manipulation — a novel approach to time-locked cryptography.

### 12.5 Signal Banner
A 5-column at-a-glance overview of cipher signal strengths, using color intensity and glow effects to immediately communicate which cipher family the ciphertext most likely belongs to — designed for rapid triage.

### 12.6 Forensic Report
A detailed downloadable investigation report summarizing all metrics, cipher scores, detection reasoning, and recovered plaintext — formatted as a professional forensic analysis document.

### 12.7 Shamir's Secret Sharing
Implements Lagrange polynomial interpolation for (k, n) threshold secret sharing — a rarely implemented feature in general cryptographic education platforms.

### 12.8 Chaos Cipher
Uses the **logistic map** (x_{n+1} = r · x_n · (1 − x_n)) as a pseudorandom key generator, demonstrating how chaotic systems can be applied in cryptography.

### 12.9 LSB Image Steganography
Hides arbitrary text in PNG images by modifying the least significant bit of each pixel channel — with visual pixel-inspection view on decode.

---

## 13. Conclusion

CryptoBreak is a comprehensive, unified platform for **cryptographic learning, analysis, and research**. It bridges the gap between abstract cryptographic theory and practical hands-on experimentation by providing:

- **12 fully functional cipher modules** with encrypt, decrypt, and attack capabilities
- An **intelligent Investigation Lab** that automatically detects and attacks unknown ciphertexts using multiple statistical methods
- **Novel features** not found in existing tools: Chi-shift heatmap, transposition detection via raw chi², internet time-locked vault, forensic report generation
- A **premium, animated UI** that makes cryptography accessible and engaging to students, educators, and security professionals

The platform demonstrates that classical cryptographic vulnerabilities are not just historical — they are understandable, reproducible, and teachable through interactive tooling. The Investigation Lab in particular demonstrates how a **multi-signal statistical approach** significantly outperforms single-metric cipher classification, achieving reliable detection across Caesar, Vigenère, Playfair, Hill, Monoalphabetic, and Transposition ciphers.

> **CryptoBreak represents a complete end-to-end cryptographic education and research workbench — built entirely from first principles.**

---

*Stack: React + TypeScript + Vite (Frontend) · Python + Flask (Backend) · SQLite (Database)*
