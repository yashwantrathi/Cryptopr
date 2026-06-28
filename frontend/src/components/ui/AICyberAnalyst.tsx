import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, ShieldAlert, Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';

interface AnalystProfile {
  threat: string;
  threatColor: string;
  assessment: string;
  weakness: string;
  attackVector: string;
  defense: string[];
}

export const ANALYST_DB: Record<string, AnalystProfile> = {
  caesar: {
    threat: 'CRITICAL',
    threatColor: '#ef4444',
    assessment: 'This ciphertext strongly matches a Caesar (shift) cipher — a monoalphabetic substitution with a 26-element keyspace. Detection confidence: 99%. The entire keyspace can be exhausted in under 1 millisecond on any modern processor.',
    weakness: 'Keyspace of only 26. No diffusion, no confusion. Frequency distribution of ciphertext letters is identical to plaintext distribution, shifted by a constant.',
    attackVector: 'Brute-force all 26 shifts; score each candidate with English letter frequency χ² test. Best shift is identified in O(26n) time.',
    defense: [
      'Abandon Caesar entirely — it has no viable defense.',
      'Use AES-256-GCM for symmetric encryption.',
      'Use ChaCha20-Poly1305 for performance-sensitive applications.',
    ],
  },
  frequency: {
    threat: 'CRITICAL',
    threatColor: '#ef4444',
    assessment: 'Monoalphabetic substitution ciphers are trivially broken by statistical frequency analysis. English plaintext has a highly non-uniform letter distribution (E=12.7%). Any 1:1 substitution preserves this distribution in ciphertext.',
    weakness: 'Preserves unigram frequency distribution. Letter frequencies in ciphertext directly reveal the substitution mapping for sufficiently long texts (>100 chars).',
    attackVector: 'Rank ciphertext letters by frequency. Map most-frequent → E, next → T, etc. Chi-squared scoring identifies best mapping. Works on any monoalphabetic cipher.',
    defense: [
      'Use polyalphabetic ciphers (Vigenère, ADFGVX) to flatten frequency distribution.',
      'Better: use modern stream ciphers (AES-CTR, ChaCha20) — output is computationally indistinguishable from random.',
      'Homophonic substitution (multiple cipher symbols per plaintext letter) is a partial mitigation.',
    ],
  },
  vigenere: {
    threat: 'HIGH',
    threatColor: '#f97316',
    assessment: 'Vigenère is a polyalphabetic cipher that masks single-letter frequencies. However, it is vulnerable to Kasiski examination and Index of Coincidence analysis, which reveal the key length and allow it to be broken as multiple interleaved Caesar ciphers.',
    weakness: 'Uses a repeating keyword. The Index of Coincidence reveals when columns are monoalphabetic. Repeated sequences in the ciphertext expose the key length.',
    attackVector: '1. Kasiski exam to find key length candidates. 2. Verify with IoC. 3. Break into n columns. 4. Perform Caesar frequency analysis on each column independently to recover the keyword.',
    defense: [
      'Use a key that is truly random and as long as the message (One-Time Pad) to achieve perfect secrecy.',
      'Modern stream ciphers like ChaCha20 generate a non-repeating keystream, solving this issue completely.',
    ],
  },
  playfair: {
    threat: 'HIGH',
    threatColor: '#f97316',
    assessment: 'Playfair is a digraph substitution cipher — it encrypts letter pairs, providing some resistance to basic frequency analysis. However, it remains vulnerable to digraph frequency analysis and known-plaintext attacks.',
    weakness: 'Only 25! possible keys (≈15.5 × 10²⁴), but key recovery is practical with ~20 known plaintext digraphs. Digraph frequencies in English (TH, HE, IN) still manifest in ciphertext.',
    attackVector: 'Collect ciphertext digraph frequencies. Map to English digraph distribution. Partial known-plaintext allows full key recovery via structural analysis of the 5×5 Polybius square.',
    defense: [
      'Replace with a modern block cipher (AES-128+).',
      'If historical context required, pair with key stretching and random padding.',
      'Consider columnar transposition on top of substitution as a historical hardener.',
    ],
  },
  hill: {
    threat: 'HIGH',
    threatColor: '#f97316',
    assessment: 'Hill cipher is a linear algebraic cipher using matrix multiplication over GF(26). It is completely broken by known-plaintext attack — providing just n² letter pairs immediately reveals the key matrix.',
    weakness: 'Fully linear. Given n plaintext-ciphertext pairs (where n = matrix dimension), the key matrix K can be recovered by solving a system of linear equations: K = P⁻¹C (mod 26).',
    attackVector: 'Known-plaintext: construct plaintext matrix P and ciphertext matrix C. If det(P) is coprime to 26, compute K = P⁻¹ · C (mod 26). Key recovery is instant with sufficient known pairs.',
    defense: [
      'The Hill cipher is pedagogically interesting but cryptographically obsolete.',
      'Modern replacement: AES with proper key scheduling provides non-linearity via S-boxes.',
      'Never use linear algebraic ciphers in practice — linearity is the original sin of cipher design.',
    ],
  },
  rsa: {
    threat: 'CRITICAL',
    threatColor: '#ef4444',
    assessment: 'The RSA modulus in this simulation is critically small (≤128-bit). For any n < 2⁵¹², integer factorization via trial division completes in seconds. This is not a hypothetical weakness — it is an immediate, practical threat.',
    weakness: 'RSA security rests entirely on the difficulty of factoring n = p × q. For n < 2⁵¹², trial division up to √n is trivially fast. For n < 2¹⁰²⁴, GNFS with consumer hardware factors in hours.',
    attackVector: 'Trial division up to √n recovers p and q. Then φ(n) = (p-1)(q-1), d = e⁻¹ mod φ(n). The private key is fully recovered.',
    defense: [
      'Use RSA-2048 as the absolute minimum; prefer RSA-4096.',
      'Use OAEP padding — textbook RSA without padding is also vulnerable to other attacks.',
      'Consider migrating to ECDSA (P-256) or Ed25519 — equivalent security at much smaller key sizes.',
      'Post-quantum future: CRYSTALS-Kyber (NIST PQC standard) for key encapsulation.',
    ],
  },
  hash: {
    threat: 'CRITICAL',
    threatColor: '#ef4444',
    assessment: 'Unsalted MD5 and SHA-1 password hashes are trivially cracked by dictionary and rainbow table attacks. Precomputed tables for all common passwords exist publicly. These hash functions were not designed for password storage.',
    weakness: 'MD5 and SHA-1 are fast (billions of hashes/second on GPU). No salt means identical passwords produce identical hashes. Rainbow tables precompute hash → plaintext mappings for entire wordlists.',
    attackVector: 'Dictionary attack: hash each candidate from wordlist, compare to target. GPU-accelerated: MD5 at ~200 billion hashes/second. A 8-char lowercase password cracks in seconds.',
    defense: [
      'Use bcrypt (cost factor ≥12), scrypt, or Argon2id for password hashing.',
      'Always use a unique random salt (≥16 bytes) per password.',
      'Add a server-side secret pepper (stored separately from the database).',
      'Argon2id (NIST recommendation) is the current gold standard for new systems.',
    ],
  },
  dh: {
    threat: 'MEDIUM',
    threatColor: '#facc15',
    assessment: 'Diffie-Hellman key exchange is secure against passive eavesdroppers but completely vulnerable to active man-in-the-middle attacks when no authentication is present. An attacker who can intercept and modify traffic can establish independent sessions with both parties.',
    weakness: 'The core DH problem (discrete log) is computationally hard. However, without authentication, nothing prevents MITM. Both parties will believe they share a key — but each shares a key only with the attacker.',
    attackVector: 'Attacker intercepts Alice→Bob. Responds to Alice as Bob, and to Bob as Alice. Establishes two separate DH sessions. Decrypts, reads, re-encrypts all traffic in real-time.',
    defense: [
      'Always authenticate DH sessions — use certificates (TLS) or pre-shared keys.',
      'Use ECDH (elliptic-curve variant) with X25519 — same security, much smaller keys.',
      'TLS 1.3 uses ephemeral ECDH (ECDHE) — provides forward secrecy even if long-term key is compromised.',
      'Station-to-Station (STS) protocol provides authenticated key exchange.',
    ],
  },
  comparison: {
    threat: 'LOW',
    threatColor: '#a3e635',
    assessment: 'This module provides a comparative analysis of cryptographic algorithm strengths. Modern algorithms (AES-256, RSA-2048+, SHA-3, ChaCha20) provide security margins far exceeding any foreseeable threat — including quantum computing with Grover\'s algorithm (which halves the effective key length).',
    weakness: 'Implementation vulnerabilities (side-channels, padding oracles, nonce reuse) remain the primary threat to modern algorithms, not mathematical cryptanalysis.',
    attackVector: 'Side-channel attacks, implementation bugs, and protocol misuse are more realistic attack surfaces than mathematical breaks of AES or SHA-3.',
    defense: [
      'Use audited cryptographic libraries (OpenSSL, libsodium, BoringSSL) — never roll your own crypto.',
      'Ensure proper IV/nonce uniqueness — nonce reuse in AES-GCM is catastrophic.',
      'Prefer AEAD modes (AES-GCM, ChaCha20-Poly1305) — they provide both confidentiality and integrity.',
      'Follow NIST 800-131A for algorithm transition guidance.',
    ],
  },
};

// Typewriter effect hook
const useTypewriter = (text: string, speed = 18) => {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const idxRef = useRef(0);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    idxRef.current = 0;
    const interval = setInterval(() => {
      idxRef.current++;
      setDisplayed(text.slice(0, idxRef.current));
      if (idxRef.current >= text.length) {
        setDone(true);
        clearInterval(interval);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return { displayed, done };
};

interface AICyberAnalystProps {
  moduleId: string;
}

const AICyberAnalyst = ({ moduleId }: AICyberAnalystProps) => {
  const [expanded, setExpanded] = useState(false);
  const profile = ANALYST_DB[moduleId] ?? ANALYST_DB['comparison'];
  const { displayed } = useTypewriter(profile.assessment, 16);

  return (
    <div className="glass-card overflow-hidden" style={{ borderColor: `${profile.threatColor}20` }}>
      {/* Header */}
      <button
        className="w-full flex items-center gap-3 px-4 py-3 border-b border-white/5 text-left"
        style={{ background: `linear-gradient(90deg, ${profile.threatColor}0a, transparent)` }}
        onClick={() => setExpanded(e => !e)}
      >
        <div className="relative">
          <Bot size={18} style={{ color: profile.threatColor }} />
          <motion.div
            className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
            style={{ background: profile.threatColor }}
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-mono font-bold text-gray-300 uppercase tracking-widest">AI Cyber Analyst</div>
        </div>
        <span
          className="text-[9px] font-mono font-bold px-2 py-0.5 rounded border shrink-0"
          style={{
            color: profile.threatColor,
            borderColor: `${profile.threatColor}50`,
            background: `${profile.threatColor}15`,
          }}
        >
          {profile.threat}
        </span>
        <div className="text-gray-600 shrink-0">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {/* Assessment (always visible) */}
      <div className="px-4 py-3">
        <p className="text-xs text-gray-300 font-mono leading-relaxed">
          {displayed}
          <motion.span
            className="inline-block w-0.5 h-3 bg-gray-400 ml-0.5 align-middle"
            animate={{ opacity: [1, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
          />
        </p>
      </div>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
              {/* Weakness */}
              <div>
                <div className="flex items-center gap-1.5 text-[9px] font-mono text-red-400 uppercase tracking-widest mb-1.5">
                  <ShieldAlert size={10} />
                  Identified Weakness
                </div>
                <p className="text-[11px] text-gray-400 font-mono leading-relaxed bg-red-500/5 border border-red-500/10 rounded-lg p-2.5">
                  {profile.weakness}
                </p>
              </div>

              {/* Attack vector */}
              <div>
                <div className="flex items-center gap-1.5 text-[9px] font-mono text-yellow-400 uppercase tracking-widest mb-1.5">
                  <ShieldAlert size={10} />
                  Attack Vector
                </div>
                <p className="text-[11px] text-gray-400 font-mono leading-relaxed bg-yellow-500/5 border border-yellow-500/10 rounded-lg p-2.5">
                  {profile.attackVector}
                </p>
              </div>

              {/* Defense */}
              <div>
                <div className="flex items-center gap-1.5 text-[9px] font-mono text-cyber-green uppercase tracking-widest mb-1.5">
                  <Lightbulb size={10} />
                  Defense Recommendations
                </div>
                <ul className="space-y-1.5">
                  {profile.defense.map((d, i) => (
                    <li
                      key={i}
                      className="text-[11px] text-gray-400 font-mono leading-relaxed flex gap-2 bg-cyber-green/5 border border-cyber-green/10 rounded-lg p-2"
                    >
                      <span className="text-cyber-green shrink-0 font-bold">{i + 1}.</span>
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AICyberAnalyst;
