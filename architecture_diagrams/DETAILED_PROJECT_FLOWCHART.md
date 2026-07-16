# Detailed Project Flowchart

This flowchart represents the end-to-end user journey and backend processing architecture across all major subsystems of CryptoBreak.

```mermaid
flowchart TD
    %% Define Styles
    classDef user fill:#2d3748,stroke:#4fd1c5,stroke-width:2px,color:#fff
    classDef ui fill:#1a202c,stroke:#63b3ed,stroke-width:2px,color:#fff
    classDef engine fill:#2d3748,stroke:#f6e05e,stroke-width:2px,color:#fff
    classDef db fill:#1a202c,stroke:#f56565,stroke-width:2px,color:#fff

    START([User Accesses CryptoBreak]):::user --> LANDING[Landing Page / Auth]:::ui
    LANDING --> DASHBOARD[Main Dashboard]:::ui
    
    %% Main Navigation Paths
    DASHBOARD --> NAV_LAB[CryptoLab\n(12 Cipher Modules)]:::ui
    DASHBOARD --> NAV_INV[Investigation Lab\n(Unknown Cipher Analysis)]:::ui
    DASHBOARD --> NAV_VAULT[CryptoVault\n(Time-locked Storage)]:::ui
    DASHBOARD --> NAV_PASS[Password Analyzer]:::ui
    
    %% --- Path 1: CryptoLab ---
    NAV_LAB --> SELECT_CIPHER{Select Cipher Type}:::ui
    SELECT_CIPHER --> CLASSICAL[Classical Ciphers\nCaesar, Vigenere, Playfair, Hill, Mono]:::ui
    SELECT_CIPHER --> MODERN[Modern & Advanced\nRSA, Hash, Stego, Chaos, SS, DH]:::ui
    
    CLASSICAL --> ACTION1{Choose Action}:::ui
    MODERN --> ACTION2{Choose Action}:::ui
    
    ACTION1 --> |Encrypt/Decrypt| API_ENC1[Backend API Request]:::engine
    ACTION1 --> |Cryptanalysis/Attack| API_ATTACK[Backend Attack Request]:::engine
    
    ACTION2 --> |Process Data| API_ENC2[Backend API Request]:::engine
    
    API_ENC1 --> ENGINE_ENC[Cryptographic Engine\nExecute Algorithm]:::engine
    API_ATTACK --> ENGINE_ATTACK[Attack Engine\nBrute-force, Frequency, Math]:::engine
    API_ENC2 --> ENGINE_MODERN[Advanced Engine\nRSA Math, Hash Gens, LSB Stego]:::engine
    
    ENGINE_ENC --> RES_LAB[Return Processed Text]:::ui
    ENGINE_ATTACK --> RES_LAB
    ENGINE_MODERN --> RES_LAB
    
    %% --- Path 2: Investigation Lab ---
    NAV_INV --> INV_INPUT[Input Unknown Ciphertext]:::ui
    INV_INPUT --> INV_P1[Phase 1: Metrics\nLength, Entropy, Unique Chars]:::engine
    INV_P1 --> INV_P2[Phase 2: Frequency Analysis\nIoC, Chi², Kasiski, Bigrams]:::engine
    INV_P2 --> INV_P3[Phase 3: Cipher Scoring\nEvaluate signals for 6 cipher families]:::engine
    INV_P3 --> INV_P4[Phase 4: Attack Recommendation]:::engine
    INV_P4 --> INV_P5{Auto-Attack Supported?}:::engine
    
    INV_P5 -- Yes\n(Caesar, Vigenere, Mono) --> INV_AUTO[Execute Auto-Attack]:::engine
    INV_P5 -- No\n(Playfair, Hill, Transposition) --> INV_MANUAL[Recommend Manual Lab]:::ui
    
    INV_AUTO --> INV_OUT[Generate Forensic Report &\nShow Decrypted Output]:::ui
    INV_MANUAL --> INV_OUT
    
    %% --- Path 3: CryptoVault ---
    NAV_VAULT --> VAULT_ACTION{Lock or Unlock?}:::ui
    
    VAULT_ACTION --> |Lock| VAULT_LOCK[Input Files + Time Delay]:::ui
    VAULT_LOCK --> VAULT_API1[Fetch Current Time\nBinance API]:::db
    VAULT_API1 --> VAULT_ENC[AES-CBC Encrypt\nEmbed Unlock Timestamp]:::engine
    VAULT_ENC --> VAULT_DL[Download .vault File]:::ui
    
    VAULT_ACTION --> |Unlock| VAULT_UNLOCK[Upload .vault File]:::ui
    VAULT_UNLOCK --> VAULT_API2[Fetch Current Time\nBinance API]:::db
    VAULT_API2 --> VAULT_CHECK{Current Time >= Unlock Time?}:::engine
    VAULT_CHECK -- Yes --> VAULT_DEC[AES-CBC Decrypt]:::engine
    VAULT_CHECK -- No --> VAULT_REJECT[Reject: Show Time Remaining]:::ui
    VAULT_DEC --> VAULT_DL2[Download Unlocked Files]:::ui
    
    %% --- Path 4: Password Analyzer ---
    NAV_PASS --> PASS_INPUT[Input Password]:::ui
    PASS_INPUT --> PASS_EVAL[Evaluate Entropy &\nCheck Breach Patterns]:::engine
    PASS_EVAL --> PASS_OUT[Show Strength Score &\nVulnerability Report]:::ui
```
