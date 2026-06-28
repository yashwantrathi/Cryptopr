# CryptoBreak — Architecture Diagrams

> **Project:** CryptoBreak — Full-Stack Cryptography Education & Analysis Platform  
> **Stack:** React 19 + TypeScript + Vite (Frontend) │ Python Flask (Backend) │ SQLite (Database)

---

## 1. High-Level System Architecture

The system follows a **client-server** architecture with a clear separation between a React SPA frontend and a Python Flask REST API backend.

```mermaid
graph TB
    subgraph CLIENT["🖥️ Client Browser"]
        direction TB
        SPA["React 19 SPA<br/><i>TypeScript + Vite + TailwindCSS</i>"]
        CRYPTOJS["CryptoJS<br/><i>Client-Side AES Decryption</i>"]
        THREEJS["Three.js<br/><i>3D Lorenz Attractor</i>"]
        RECHARTS["Recharts<br/><i>Data Visualization</i>"]
        FRAMER["Framer Motion<br/><i>Animations</i>"]

        SPA --- CRYPTOJS
        SPA --- THREEJS
        SPA --- RECHARTS
        SPA --- FRAMER
    end

    subgraph NETWORK["🌐 Network Layer"]
        AXIOS["Axios HTTP Client<br/><i>REST API Calls (JSON)</i>"]
        CORS["Flask-CORS<br/><i>Cross-Origin Handling</i>"]
    end

    subgraph SERVER["⚙️ Flask Backend — Port 5000"]
        direction TB
        APP["app.py<br/><i>25 API Endpoints</i>"]
        MODULES["Crypto Modules<br/><i>14 Python Modules</i>"]
        AI["AI Confidence Engine<br/><i>Gemini API (optional)</i>"]
        ORM["Flask-SQLAlchemy<br/><i>ORM Layer</i>"]

        APP --> MODULES
        APP --> AI
        APP --> ORM
    end

    subgraph DATA["🗄️ Data Layer"]
        SQLITE[("SQLite<br/>crypto.db")]
        UPLOADS["uploads/<br/><i>File Storage</i>"]
        ENV[".env<br/><i>API Keys</i>"]
    end

    SPA -->|"HTTP Requests"| AXIOS
    AXIOS -->|"REST JSON"| CORS
    CORS --> APP
    ORM --> SQLITE
    APP --> UPLOADS
    AI -.->|"Optional"| ENV

    style CLIENT fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#e2e8f0
    style NETWORK fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#e2e8f0
    style SERVER fill:#1a1a2e,stroke:#a78bfa,stroke-width:2px,color:#e2e8f0
    style DATA fill:#162027,stroke:#2dd4bf,stroke-width:2px,color:#e2e8f0
```

---

## 2. Frontend Component Hierarchy

The frontend uses React Router for navigation with a `DashboardLayout` wrapper providing sidebar + content layout for all inner pages.

```mermaid
graph TD
    MAIN["main.tsx<br/><i>Entry Point</i>"] --> APP["App.tsx<br/><i>Router Setup</i>"]

    APP --> LANDING["/ — LandingPage.tsx<br/><i>Hero, Features, CTA</i>"]
    APP --> LAYOUT["DashboardLayout.tsx<br/><i>Sidebar + Outlet</i>"]

    LAYOUT --> SIDEBAR["Sidebar.tsx<br/><i>Navigation Links</i>"]

    LAYOUT --> DASH["/dashboard — Dashboard.tsx<br/><i>Navigation Hub</i>"]
    LAYOUT --> LAB["/lab — CryptoLab.tsx<br/><i>Tabbed Module Host</i>"]
    LAYOUT --> VAULT["/vault — CryptoVault.tsx<br/><i>Time-Locked File Vault</i>"]
    LAYOUT --> INVEST["/investigate — InvestigationLab.tsx<br/><i>Cipher Detection Engine</i>"]
    LAYOUT --> VALID["/validate — SystemValidation.tsx<br/><i>API Health Checker</i>"]

    LAB --> M1["CaesarModule.tsx"]
    LAB --> M2["FrequencyModule.tsx"]
    LAB --> M3["PlayfairModule.tsx"]
    LAB --> M4["HillModule.tsx"]
    LAB --> M5["RSAModule.tsx"]
    LAB --> M6["HashModule.tsx"]
    LAB --> M7["DHModule.tsx"]
    LAB --> M8["VigenereModule.tsx"]
    LAB --> M9["ChaosModule.tsx"]
    LAB --> M10["SecretSharingModule.tsx"]
    LAB --> M11["PasswordModule.tsx"]
    LAB --> M12["SteganographyModule.tsx"]

    subgraph UI_COMPONENTS["Shared UI Components"]
        U1["AICyberAnalyst.tsx"]
        U2["AchievementToast.tsx"]
        U3["AttackLog.tsx"]
        U4["AttackTimeline.tsx"]
        U5["ConfidenceBar.tsx"]
        U6["ForensicReport.tsx"]
        U7["InvestigationGraph.tsx"]
        U8["SecurityScoreWidget.tsx"]
        U9["TheoryPanel.tsx"]
    end

    INVEST --> U1
    INVEST --> U6
    INVEST --> U7
    INVEST --> U4
    LAB --> U3
    LAB --> U5
    LAB --> U9
    LAB --> U8
    DASH --> U2

    style MAIN fill:#0c0c1d,stroke:#60a5fa,color:#e2e8f0
    style APP fill:#0c0c1d,stroke:#60a5fa,color:#e2e8f0
    style LAYOUT fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#e2e8f0
    style LAB fill:#1a1a2e,stroke:#c084fc,stroke-width:2px,color:#e2e8f0
    style UI_COMPONENTS fill:#162027,stroke:#2dd4bf,stroke-width:1px,color:#e2e8f0
```

---

## 3. Backend Module Architecture

The Flask `app.py` acts as the central API router, delegating to 14 specialized crypto modules and 1 utility module.

```mermaid
graph LR
    subgraph API_LAYER["Flask API Layer — app.py"]
        HEALTH["/api/health"]
        CAESAR_EP["/api/modules/caesar/*"]
        FREQ_EP["/api/modules/frequency/*"]
        PLAY_EP["/api/modules/playfair/*"]
        HILL_EP["/api/modules/hill/*"]
        RSA_EP["/api/modules/rsa/*"]
        HASH_EP["/api/modules/hash/*"]
        DH_EP["/api/modules/dh/*"]
        VIG_EP["/api/vigenere/*"]
        CHAOS_EP["/api/chaos/*"]
        SS_EP["/api/secret-sharing/*"]
        PWD_EP["/api/password/*"]
        STEG_EP["/api/stego/*"]
        INV_EP["/api/investigate"]
        VAULT_EP["/api/vault/*"]
    end

    subgraph CLASSICAL["Classical Ciphers"]
        C1["caesar.py<br/><i>Brute Force + Scoring</i>"]
        C2["frequency.py<br/><i>Chi-Squared Analysis</i>"]
        C3["playfair.py<br/><i>5×5 Polybius Square</i>"]
        C4["hill.py<br/><i>Linear Algebra mod 26</i>"]
        C5["vigenere.py<br/><i>Full Cryptanalysis Pipeline</i>"]
    end

    subgraph MODERN["Modern Cryptography"]
        M1["rsa_attack.py<br/><i>Pollard's ρ Factorization</i>"]
        M2["dh.py<br/><i>Key Exchange + MITM</i>"]
        M3["hash.py<br/><i>Dictionary + Rule-Based Attack</i>"]
        M4["chaos_cipher.py<br/><i>Lorenz Attractor Stream Cipher</i>"]
        M5["secret_sharing.py<br/><i>Shamir's (k,n) Threshold</i>"]
    end

    subgraph TOOLS["Security Tools"]
        T1["password_analyzer.py<br/><i>Entropy + Crack Time</i>"]
        T2["steganography.py<br/><i>LSB Image Encoding</i>"]
        T3["vault.py<br/><i>AES-256-CBC Time-Lock</i>"]
        T4["investigator.py<br/><i>Cipher Detection Engine</i>"]
    end

    subgraph UTILS["Utilities"]
        AI["ai_confidence_engine.py<br/><i>Gemini AI Re-ranking</i>"]
    end

    CAESAR_EP --> C1
    FREQ_EP --> C2
    PLAY_EP --> C3
    HILL_EP --> C4
    VIG_EP --> C5
    RSA_EP --> M1
    DH_EP --> M2
    HASH_EP --> M3
    CHAOS_EP --> M4
    SS_EP --> M5
    PWD_EP --> T1
    STEG_EP --> T2
    VAULT_EP --> T3
    INV_EP --> T4

    C1 -.-> AI
    C2 -.-> AI
    C4 -.-> AI
    C5 -.-> AI
    T4 --> C2

    style API_LAYER fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#e2e8f0
    style CLASSICAL fill:#1e1b4b,stroke:#a78bfa,stroke-width:2px,color:#e2e8f0
    style MODERN fill:#1a2332,stroke:#60a5fa,stroke-width:2px,color:#e2e8f0
    style TOOLS fill:#162027,stroke:#2dd4bf,stroke-width:2px,color:#e2e8f0
    style UTILS fill:#2d1f0e,stroke:#fbbf24,stroke-width:2px,color:#e2e8f0
```

---

## 4. Request Lifecycle & Data Flow

This diagram traces a typical user interaction from the frontend through to the backend and back.

```mermaid
sequenceDiagram
    participant User as 👤 User
    participant UI as React Frontend<br/>(localhost:5173)
    participant Axios as Axios HTTP
    participant Flask as Flask API<br/>(localhost:5000)
    participant Module as Crypto Module
    participant AI as AI Engine<br/>(Optional)
    participant DB as SQLite

    User->>UI: Interacts with Crypto Lab
    UI->>UI: Validates input (TypeScript)
    UI->>Axios: POST /api/modules/{module}/{action}
    Axios->>Flask: JSON Request Body
    Flask->>Flask: Route matching + CORS
    Flask->>Module: Delegates to module function
    Module->>Module: Performs cryptographic computation
    
    alt AI Enabled
        Module->>AI: Send top candidates
        AI-->>Module: Re-ranked results + confidence
    end

    alt DB Needed
        Module->>DB: Query / Store results
        DB-->>Module: Data response
    end

    Module-->>Flask: Returns computation result
    Flask-->>Axios: JSON Response (200 OK)
    Axios-->>UI: Parsed response data
    UI->>UI: Render results (Recharts, Three.js, etc.)
    UI-->>User: Displays analysis, charts, visualizations
```

---

## 5. CryptoVault — Zero-Knowledge Security Flow

The vault uses a unique **zero-knowledge** design where the server encrypts but the client decrypts — the AES key is never transmitted.

```mermaid
sequenceDiagram
    participant User as 👤 User
    participant Frontend as React + CryptoJS
    participant Backend as Flask + PyCryptodome
    participant Storage as File System

    Note over User,Storage: ── ENCRYPTION (Server-Side) ──

    User->>Frontend: Upload file + password + unlock time
    Frontend->>Backend: POST /api/vault/pack<br/>(multipart: file + password + timestamps)
    Backend->>Backend: Generate random Salt (32B) + IV (16B)
    Backend->>Backend: PBKDF2-HMAC-SHA256<br/>(password, salt, 310K iterations) → AES Key
    Backend->>Backend: AES-256-CBC Encrypt(file_data, key, IV)
    Backend->>Backend: SHA-256(original_file) → integrity hash
    Backend->>Backend: Assemble .cvault JSON<br/>(header + metadata + base64 payload)
    Backend-->>Frontend: Download .cvault file
    Backend->>Backend: 🗑️ Discard AES key from memory

    Note over User,Storage: ── DECRYPTION (Client-Side) ──

    User->>Frontend: Upload .cvault + enter password
    Frontend->>Frontend: Parse .cvault JSON metadata
    Frontend->>Frontend: Check system clock vs unlock_timestamp
    
    alt Before unlock time
        Frontend-->>User: ⏳ "Vault is still locked"
    else After unlock / before close
        Frontend->>Frontend: PBKDF2(password, salt, 310K) → AES Key
        Frontend->>Frontend: AES-256-CBC Decrypt(payload, key, IV)
        Frontend->>Frontend: SHA-256(decrypted) vs original_sha256
        alt Hash matches
            Frontend-->>User: ✅ Download decrypted file
        else Hash mismatch
            Frontend-->>User: ❌ Wrong password or corrupted
        end
    else After close time
        Frontend-->>User: 🔒 "Vault has expired"
    end
```

---

## 6. Module Dependency Graph

Shows internal dependencies between backend modules and external Python libraries.

```mermaid
graph TD
    subgraph EXTERNAL["External Libraries"]
        NUMPY["NumPy"]
        SYMPY["SymPy"]
        PYCRYPTO["PyCryptodome"]
        FERNET["cryptography<br/>(Fernet)"]
        PIL["Pillow (PIL)"]
        HASHLIB["hashlib<br/>(built-in)"]
        GEMINI["google-generativeai"]
        DOTENV["python-dotenv"]
    end

    subgraph MODULES["Backend Modules"]
        CAESAR["caesar.py"]
        FREQ["frequency.py"]
        PLAYFAIR["playfair.py"]
        HILL["hill.py"]
        RSA["rsa_attack.py"]
        HASH["hash.py"]
        DH["dh.py"]
        VIG["vigenere.py"]
        CHAOS["chaos_cipher.py"]
        SS["secret_sharing.py"]
        PWD["password_analyzer.py"]
        STEGO["steganography.py"]
        INV["investigator.py"]
        VAULT["vault.py"]
    end

    subgraph UTILS_LAYER["Utils"]
        AI["ai_confidence_engine.py"]
    end

    %% Module → External Library
    HILL -->|"Matrix ops"| NUMPY
    HILL -->|"Modular inverse"| SYMPY
    VAULT -->|"AES-256-CBC"| PYCRYPTO
    STEGO -->|"Fernet AES"| FERNET
    STEGO -->|"Image I/O"| PIL
    HASH -->|"MD5/SHA-1/SHA-256"| HASHLIB
    RSA -->|"Primes"| PYCRYPTO
    AI -.->|"Optional"| GEMINI
    AI -.->|".env loading"| DOTENV

    %% Module → Module (internal)
    INV -->|"Chi-squared shift"| FREQ
    CAESAR -.->|"AI scoring"| AI
    FREQ -.->|"AI scoring"| AI
    HILL -.->|"AI scoring"| AI
    VIG -.->|"AI scoring"| AI

    %% Pure stdlib modules (no external deps)
    CAESAR -.->|"stdlib only"| HASHLIB
    DH -.->|"stdlib only"| HASHLIB
    SS -.->|"stdlib only"| HASHLIB

    style EXTERNAL fill:#1e293b,stroke:#f59e0b,stroke-width:2px,color:#fde68a
    style MODULES fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#e2e8f0
    style UTILS_LAYER fill:#2d1f0e,stroke:#fbbf24,stroke-width:2px,color:#e2e8f0
```

---

## 7. Investigation Lab — Cipher Detection Pipeline

The `investigator.py` module runs a 5-phase analysis pipeline to automatically detect cipher types.

```mermaid
flowchart TD
    INPUT["📝 Unknown Ciphertext"] --> P1

    subgraph P1["Phase 1: Preliminary Metrics"]
        LEN["Length"]
        UNQ["Unique Letter Count"]
        ENT["Shannon Entropy"]
        IC["Index of Coincidence"]
        NGRAM["Repeated Bi/Trigrams"]
    end

    P1 --> P2

    subgraph P2["Phase 2: Statistical Analysis"]
        FREQ_HIST["Full A-Z Frequency Histogram"]
        CHI["Chi-Squared Score"]
        SHIFT["Best Caesar Shift<br/>(via frequency.py)"]
    end

    P2 --> P3

    subgraph P3["Phase 3: Multi-Factor Cipher Scoring"]
        direction LR
        SC_CAESAR["Caesar<br/>IC ≥ 0.055"]
        SC_MONO["Monoalphabetic<br/>IC ≥ 0.050"]
        SC_PLAY["Playfair<br/>0.035 < IC < 0.060"]
        SC_HILL["Hill<br/>0.038 < IC < 0.065"]
        SC_VIG["Vigenère<br/>IC < 0.052"]
        SC_UNK["Unknown<br/>Default"]
    end

    P3 --> P4

    subgraph P4["Phase 4: Attack Recommendation"]
        STRAT["Attack Strategy"]
        COMPLEX["Complexity Estimate"]
        SUCCESS["Success Rate"]
    end

    P4 --> P5

    subgraph P5["Phase 5: Auto-Attack"]
        CHECK{"Top cipher score ≥ 45%?"}
        ATTACK["Run Brute-Force"]
        SKIP["Return scores only"]
        CHECK -->|"Yes (Caesar/Mono)"| ATTACK
        CHECK -->|"No"| SKIP
    end

    P5 --> RESULT["📊 Detection Result<br/>Scores, Recommendation, Candidate"]

    style INPUT fill:#0f172a,stroke:#f472b6,stroke-width:2px,color:#e2e8f0
    style P1 fill:#1e1b4b,stroke:#818cf8,stroke-width:1px,color:#e2e8f0
    style P2 fill:#1e1b4b,stroke:#818cf8,stroke-width:1px,color:#e2e8f0
    style P3 fill:#1a2332,stroke:#60a5fa,stroke-width:1px,color:#e2e8f0
    style P4 fill:#162027,stroke:#2dd4bf,stroke-width:1px,color:#e2e8f0
    style P5 fill:#2d1f0e,stroke:#fbbf24,stroke-width:1px,color:#e2e8f0
    style RESULT fill:#0f172a,stroke:#34d399,stroke-width:2px,color:#e2e8f0
```

---

## 8. API Endpoint Map

All 25 REST endpoints organized by domain.

| Domain | Method | Endpoint | Module |
|---|---|---|---|
| **Health** | `GET` | `/api/health` | `app.py` |
| **Caesar** | `POST` | `/api/modules/caesar/brute-force` | `caesar.py` |
| **Frequency** | `POST` | `/api/modules/frequency/analyze` | `frequency.py` |
| **Playfair** | `POST` | `/api/modules/playfair/simulate` | `playfair.py` |
| **Hill** | `POST` | `/api/modules/hill/encrypt` | `hill.py` |
| | `POST` | `/api/modules/hill/attack` | `hill.py` |
| **RSA** | `POST` | `/api/modules/rsa/generate` | `rsa_attack.py` |
| | `POST` | `/api/modules/rsa/attack` | `rsa_attack.py` |
| **Hash** | `POST` | `/api/modules/hash/generate` | `hash.py` |
| | `POST` | `/api/modules/hash/attack` | `hash.py` |
| | `POST` | `/api/modules/hash/attack-rules` | `hash.py` |
| **DH** | `POST` | `/api/modules/dh/simulate` | `dh.py` |
| **Vigenère** | `POST` | `/api/vigenere/analyze` | `vigenere.py` |
| | `POST` | `/api/vigenere/encrypt` | `vigenere.py` |
| **Chaos** | `POST` | `/api/chaos/orbit` | `chaos_cipher.py` |
| | `POST` | `/api/chaos/encrypt` | `chaos_cipher.py` |
| | `POST` | `/api/chaos/decrypt` | `chaos_cipher.py` |
| | `POST` | `/api/chaos/sensitivity` | `chaos_cipher.py` |
| **Secret Sharing** | `POST` | `/api/secret-sharing/split` | `secret_sharing.py` |
| | `POST` | `/api/secret-sharing/reconstruct` | `secret_sharing.py` |
| | `POST` | `/api/secret-sharing/demo` | `secret_sharing.py` |
| **Password** | `POST` | `/api/password/analyze` | `password_analyzer.py` |
| **Steganography** | `POST` | `/api/stego/encode` | `steganography.py` |
| | `POST` | `/api/stego/decode` | `steganography.py` |
| **Vault** | `POST` | `/api/vault/pack` | `vault.py` |
| **Investigation** | `POST` | `/api/investigate` | `investigator.py` |

---

## 9. Technology Stack Summary

```mermaid
graph LR
    subgraph FRONTEND["Frontend"]
        direction TB
        F1["React 19"]
        F2["TypeScript 6"]
        F3["Vite 8"]
        F4["TailwindCSS 3.4"]
        F5["Framer Motion 12"]
        F6["Axios 1.16"]
        F7["Recharts 3.8"]
        F8["Three.js 0.184"]
        F9["CryptoJS 4.2"]
        F10["React Router 7.16"]
        F11["Lucide React 1.17"]
    end

    subgraph BACKEND["Backend"]
        direction TB
        B1["Python 3.x"]
        B2["Flask"]
        B3["Flask-CORS"]
        B4["Flask-SQLAlchemy"]
        B5["PyCryptodome"]
        B6["cryptography (Fernet)"]
        B7["Pillow"]
        B8["NumPy"]
        B9["SymPy"]
        B10["Google Generative AI"]
    end

    subgraph DATABASE["Database"]
        D1[("SQLite")]
    end

    FRONTEND <-->|"REST API<br/>JSON over HTTP"| BACKEND
    BACKEND <--> DATABASE

    style FRONTEND fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#7dd3fc
    style BACKEND fill:#1a1a2e,stroke:#a78bfa,stroke-width:2px,color:#c4b5fd
    style DATABASE fill:#162027,stroke:#2dd4bf,stroke-width:2px,color:#5eead4
```

---

## 10. File Structure Overview

```
cryptopr/
├── PROJECT_REPORT.md                    # Full project documentation (799 lines)
│
├── backend/
│   ├── app.py                           # Flask app — 25 API routes
│   ├── .env                             # GEMINI_API_KEY
│   ├── modules/
│   │   ├── caesar.py                    # ← Classical Ciphers
│   │   ├── frequency.py                 #
│   │   ├── playfair.py                  #
│   │   ├── hill.py                      #
│   │   ├── vigenere.py                  # ← Largest module (12.5KB)
│   │   ├── rsa_attack.py               # ← Modern Crypto
│   │   ├── dh.py                        #
│   │   ├── hash.py                      #
│   │   ├── chaos_cipher.py              #
│   │   ├── secret_sharing.py            #
│   │   ├── password_analyzer.py         # ← Security Tools
│   │   ├── steganography.py             #
│   │   ├── investigator.py              # ← Detection Engine (11.5KB)
│   │   └── vault.py                     #
│   └── utils/
│       └── ai_confidence_engine.py      # Gemini AI (optional)
│
└── frontend/
    ├── index.html
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── main.tsx                     # Entry point
        ├── App.tsx                      # Router (6 routes)
        ├── index.css / App.css          # Global styles
        ├── pages/
        │   ├── LandingPage.tsx          # Marketing / Hero
        │   ├── Dashboard.tsx            # Navigation Hub
        │   ├── CryptoLab.tsx            # Tabbed Module Host
        │   ├── CryptoVault.tsx          # Time-Lock Vault (55KB — largest)
        │   ├── InvestigationLab.tsx     # Cipher Detection (33KB)
        │   ├── SystemValidation.tsx     # Health Checker
        │   └── modules/                 # 12 crypto lab modules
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
            ├── layout/
            │   ├── DashboardLayout.tsx
            │   └── Sidebar.tsx
            └── ui/                      # 9 shared UI components
                ├── AICyberAnalyst.tsx
                ├── AchievementToast.tsx
                ├── AttackLog.tsx
                ├── AttackTimeline.tsx
                ├── ConfidenceBar.tsx
                ├── ForensicReport.tsx
                ├── InvestigationGraph.tsx
                ├── SecurityScoreWidget.tsx
                └── TheoryPanel.tsx
```

---

*Architecture diagrams for CryptoBreak — generated June 2026*
