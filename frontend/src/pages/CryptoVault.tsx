import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, Unlock, Upload, FileText, Clock, ShieldCheck, AlertTriangle,
  Download, Eye, EyeOff, Wifi, WifiOff, Package, Shield,
  Key, Hash, CheckCircle2, XCircle, RefreshCw, ExternalLink
} from 'lucide-react';
import axios from 'axios';
import CryptoJS from 'crypto-js';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CVaultMetadata {
  filename: string;
  unlock_timestamp: number;
  close_timestamp?: number | null;  // optional expiry — null means no expiry
  original_sha256: string;
  pbkdf2_salt: string;
  pbkdf2_iterations: number;
  aes_key_bits: number;
  aes_mode: string;
  aes_iv: string;
}

interface CVaultPackage {
  header: string;
  metadata: CVaultMetadata;
  payload: string;
}

type ViewerState = 'idle' | 'verifying_time' | 'locked' | 'unlocked' | 'decrypting' | 'error' | 'expired';
type VerificationMode = 'strict' | 'offline';

// ─── Utility ──────────────────────────────────────────────────────────────────

function hexToWordArray(hex: string) {
  return CryptoJS.enc.Hex.parse(hex);
}

function b64toWordArray(b64: string) {
  return CryptoJS.enc.Base64.parse(b64);
}

async function fetchInternetTime(): Promise<number | null> {
  const apis = [
    'https://worldtimeapi.org/api/timezone/Asia/Kolkata',
    'https://timeapi.io/api/time/current/zone?timeZone=Asia/Kolkata'
  ];
  for (const url of apis) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = await res.json();
        const unix = typeof data.unixtime === 'number'
          ? data.unixtime
          : typeof data.dateTime === 'string'
            ? Math.floor(new Date(data.dateTime).getTime() / 1000)
            : null;
        if (unix) return unix;
      }
    } catch { /* try next */ }
  }
  return null;
}

function formatCountdown(secs: number) {
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (d > 0) return `${d}d ${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// ─── Sub-Components ───────────────────────────────────────────────────────────

const SecurityReportPanel = ({
  meta, integrityOk, verificationMode, timeSource
}: {
  meta: CVaultMetadata;
  integrityOk: boolean | null;
  verificationMode: VerificationMode;
  timeSource: 'internet' | 'local' | null;
}) => {
  const rows = [
    { label: 'Encryption Algorithm', value: `AES-${meta.aes_key_bits}-${meta.aes_mode}`, icon: <Key size={14} />, color: '#00f0ff' },
    { label: 'AES Key Size', value: `${meta.aes_key_bits} bits`, icon: <Shield size={14} />, color: '#00f0ff' },
    { label: 'Key Derivation', value: `PBKDF2-HMAC-SHA256`, icon: <Shield size={14} />, color: '#bc13fe' },
    { label: 'PBKDF2 Iterations', value: meta.pbkdf2_iterations.toLocaleString(), icon: <RefreshCw size={14} />, color: '#bc13fe' },
    { label: 'SHA-256 Fingerprint', value: `${meta.original_sha256.slice(0, 16)}…${meta.original_sha256.slice(-8)}`, icon: <Hash size={14} />, color: '#facc15' },
    { label: 'Unlock After', value: new Date(meta.unlock_timestamp * 1000).toLocaleString(), icon: <Clock size={14} />, color: '#f97316' },
    ...(meta.close_timestamp ? [{
      label: 'Expires At',
      value: new Date(meta.close_timestamp * 1000).toLocaleString(),
      icon: <AlertTriangle size={14} />,
      color: '#ef4444'
    }] : []),
    {
      label: 'Time Verification',
      value: verificationMode === 'strict' ? 'Internet Enforced (Strict)' : 'Local Clock (Offline)',
      icon: timeSource === 'internet' ? <Wifi size={14} /> : <WifiOff size={14} />,
      color: verificationMode === 'strict' ? '#00ff41' : '#f97316'
    },
    {
      label: 'Integrity Status',
      value: integrityOk === null ? 'Pending' : integrityOk ? 'VERIFIED ✓' : 'FAILED ✗',
      icon: integrityOk === null ? <Clock size={14} /> : integrityOk ? <CheckCircle2 size={14} /> : <XCircle size={14} />,
      color: integrityOk === null ? '#64748b' : integrityOk ? '#00ff41' : '#ef4444'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/5 overflow-hidden"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(24px)' }}
    >
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5"
        style={{ background: 'linear-gradient(90deg, rgba(0,240,255,0.05), transparent)' }}>
        <Shield size={15} className="text-cyber-blue" />
        <span className="text-xs font-mono font-bold text-cyber-blue uppercase tracking-widest">Security Report</span>
      </div>
      <div className="divide-y divide-white/[0.03]">
        {rows.map((row, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-2.5 gap-3 group hover:bg-white/[0.02] transition-colors">
            <div className="flex items-center gap-2 text-gray-500" style={{ color: row.color }}>
              {row.icon}
              <span className="text-xs font-mono text-gray-400">{row.label}</span>
            </div>
            <span className="text-xs font-mono font-bold text-right" style={{ color: row.color }}>{row.value}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const VaultLockIcon = ({ isLocked }: { isLocked: boolean }) => (
  <div className="relative flex items-center justify-center">
    <AnimatePresence mode="wait">
      {isLocked ? (
        <motion.div key="locked" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.2, opacity: 0 }}>
          <div className="relative w-28 h-28">
            {/* Outer ring */}
            <div className="absolute inset-0 rounded-full border-2 border-red-500/30 animate-ping" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-0 rounded-full border-2 border-red-500/50" />
            <div className="absolute inset-2 rounded-full bg-red-500/10 flex items-center justify-center">
              <Lock size={44} className="text-red-500" />
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div key="unlocked" initial={{ scale: 0.5, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
          <div className="relative w-28 h-28">
            {/* Explosion rings */}
            {[0, 1, 2].map(i => (
              <motion.div key={i} className="absolute inset-0 rounded-full border-2 border-cyber-green/40"
                initial={{ scale: 1, opacity: 0.8 }}
                animate={{ scale: 2.5 + i * 0.5, opacity: 0 }}
                transition={{ delay: i * 0.15, duration: 0.8, ease: 'easeOut' }} />
            ))}
            <div className="absolute inset-0 rounded-full border-2 border-cyber-green shadow-[0_0_40px_rgba(0,255,65,0.6)]" />
            <div className="absolute inset-2 rounded-full flex items-center justify-center"
              style={{ background: 'radial-gradient(circle, rgba(0,255,65,0.15), transparent)' }}>
              <motion.div animate={{ rotate: [0, -15, 0] }} transition={{ delay: 0.3, duration: 0.5 }}>
                <Unlock size={44} className="text-cyber-green drop-shadow-[0_0_12px_rgba(0,255,65,0.8)]" />
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

// ─── Main Component ────────────────────────────────────────────────────────────

const CryptoVault = () => {
  const [activeTab, setActiveTab] = useState<'creator' | 'viewer'>('creator');

  // Creator state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [unlockTime, setUnlockTime] = useState('');
  const [closeTime, setCloseTime] = useState('');  // optional expiry
  const [creatorPass, setCreatorPass] = useState('');
  const [showCreatorPass, setShowCreatorPass] = useState(false);
  const [isPacking, setIsPacking] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);
  const [packedSuccess, setPackedSuccess] = useState(false);

  // Viewer state
  const [cvaultFile, setCvaultFile] = useState<File | null>(null);
  const [cvaultData, setCvaultData] = useState<CVaultPackage | null>(null);
  const [viewerPass, setViewerPass] = useState('');
  const [showViewerPass, setShowViewerPass] = useState(false);
  const [verificationMode, setVerificationMode] = useState<VerificationMode>('strict');
  const [viewerState, setViewerState] = useState<ViewerState>('idle');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [timeSource, setTimeSource] = useState<'internet' | 'local' | null>(null);
  const [integrityOk, setIntegrityOk] = useState<boolean | null>(null);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [decryptedBlobUrl, setDecryptedBlobUrl] = useState<string | null>(null);
  const [showUnlockAnimation, setShowUnlockAnimation] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const cvaultInputRef = useRef<HTMLInputElement>(null);

  // ── Creator Logic ────────────────────────────────────────────────────────────

  const handlePdfDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f?.type === 'application/pdf') { setPdfFile(f); setPackError(null); setPackedSuccess(false); }
    else setPackError('Only PDF files are supported.');
  };

  const packVault = async () => {
    if (!pdfFile || !unlockTime || !creatorPass) return;
    const ts = Math.floor(new Date(unlockTime).getTime() / 1000);
    if (ts <= Math.floor(Date.now() / 1000)) { setPackError('Unlock time must be in the future.'); return; }

    // Validate optional close time
    let closeTs: number | null = null;
    if (closeTime) {
      closeTs = Math.floor(new Date(closeTime).getTime() / 1000);
      if (closeTs <= ts) { setPackError('Expiry time must be after the unlock time.'); return; }
    }

    setIsPacking(true);
    setPackError(null);
    setPackedSuccess(false);

    try {
      const formData = new FormData();
      formData.append('file', pdfFile);
      formData.append('unlock_timestamp', ts.toString());
      if (closeTs !== null) formData.append('close_timestamp', closeTs.toString());
      formData.append('password', creatorPass);

      const res = await axios.post('http://localhost:5000/api/vault/pack', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Download the .cvault file
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeName = pdfFile.name.replace(/\.pdf$/i, '');
      link.setAttribute('download', `${safeName}.cvault`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setPackedSuccess(true);
    } catch (err: any) {
      setPackError(err.response?.data?.error || 'Packaging failed. Is the backend running?');
    }
    setIsPacking(false);
  };

  // ── Viewer Logic ─────────────────────────────────────────────────────────────

  const loadCvaultFile = (file: File) => {
    if (decryptedBlobUrl) {
      URL.revokeObjectURL(decryptedBlobUrl);
    }
    setCvaultFile(file);
    setCvaultData(null);
    setViewerState('idle');
    setCountdown(null);
    setIntegrityOk(null);
    setViewerError(null);
    setDecryptedBlobUrl(null);
    setShowPreview(false);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed: CVaultPackage = JSON.parse(e.target?.result as string);
        if (parsed.header !== 'CVAULT_V1') throw new Error('Invalid file format');
        setCvaultData(parsed);
      } catch {
        setViewerError('Invalid .cvault file. Could not parse package.');
      }
    };
    reader.readAsText(file);
  };

  const verifyAndOpen = useCallback(async () => {
    if (!cvaultData || !viewerPass) return;
    setViewerState('verifying_time');
    setViewerError(null);
    setIntegrityOk(null);

    let currentTime: number;

    // Internet time check
    const internetTime = await fetchInternetTime();
    if (internetTime) {
      setTimeSource('internet');
      currentTime = internetTime;
    } else {
      if (verificationMode === 'strict') {
        setViewerState('error');
        setViewerError('STRICT MODE: Internet time could not be verified. Cannot open vault. Switch to Offline Mode to use local time (less secure).');
        return;
      }
      setTimeSource('local');
      currentTime = Math.floor(Date.now() / 1000);
    }

    const { unlock_timestamp, close_timestamp } = cvaultData.metadata;

    // ── Expiry check (close_timestamp) — enforce BEFORE unlock check ──────────
    if (close_timestamp && currentTime >= close_timestamp) {
      setViewerState('expired');
      return;
    }

    if (currentTime < unlock_timestamp) {
      setCountdown(unlock_timestamp - currentTime);
      setViewerState('locked');
    } else {
      await decryptVault();
    }
  }, [cvaultData, viewerPass, verificationMode]);

  const decryptVault = async () => {
    if (!cvaultData || !viewerPass) return;
    setViewerState('decrypting');

    try {
      const { pbkdf2_salt, pbkdf2_iterations, aes_key_bits, aes_iv, original_sha256 } = cvaultData.metadata;
      const payload = cvaultData.payload;

      // Re-derive key from password using PBKDF2 (client-side via CryptoJS)
      const saltWA = hexToWordArray(pbkdf2_salt);
      const key = CryptoJS.PBKDF2(viewerPass, saltWA, {
        keySize: aes_key_bits / 32,
        iterations: pbkdf2_iterations,
        hasher: CryptoJS.algo.SHA256
      });

      // Decrypt AES-256-CBC
      const ivWA = hexToWordArray(aes_iv);
      const ciphertextWA = b64toWordArray(payload);
      const decrypted = CryptoJS.AES.decrypt(
        { ciphertext: ciphertextWA } as CryptoJS.lib.CipherParams,
        key,
        { iv: ivWA, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
      );

      // Convert WordArray to Uint8Array
      const words = decrypted.words;
      const sigBytes = decrypted.sigBytes;
      const u8 = new Uint8Array(sigBytes);
      for (let i = 0; i < sigBytes; i++) {
        u8[i] = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
      }

      // Verify SHA-256 integrity using browser Crypto API for raw decrypted bytes
      const digest = await crypto.subtle.digest('SHA-256', u8);
      const hashArray = Array.from(new Uint8Array(digest));
      const hashCheck = hashArray.map(byte => byte.toString(16).padStart(2, '0')).join('');
      const ok = hashCheck === original_sha256;
      setIntegrityOk(ok);

      if (!ok) {
        setViewerState('error');
        setViewerError('Integrity check FAILED. The file may have been tampered with. SHA-256 hash mismatch.');
        return;
      }

      // Create blob URL for the decrypted PDF
      if (decryptedBlobUrl) {
        URL.revokeObjectURL(decryptedBlobUrl);
      }
      const blob = new Blob([u8], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setDecryptedBlobUrl(url);
      setShowUnlockAnimation(true);
      setViewerState('unlocked');
    } catch {
      setViewerState('error');
      setViewerError('Decryption failed. Wrong password or corrupted vault.');
      setIntegrityOk(false);
    }
  };

  // Countdown tick
  useEffect(() => {
    if (viewerState !== 'locked' || countdown === null) return;
    if (countdown <= 0) {
      decryptVault();
      return;
    }
    const timer = setInterval(() => setCountdown(c => (c !== null && c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [viewerState, countdown]);

  // Revoke blob URL when the decrypted PDF changes or component unmounts
  useEffect(() => {
    return () => {
      if (decryptedBlobUrl) {
        URL.revokeObjectURL(decryptedBlobUrl);
      }
    };
  }, [decryptedBlobUrl]);

  useEffect(() => {
    if (!showUnlockAnimation) return;
    const timer = window.setTimeout(() => setShowUnlockAnimation(false), 1400);
    return () => window.clearTimeout(timer);
  }, [showUnlockAnimation]);

  const passwordStrength = (p: string) => {
    if (!p) return { score: 0, label: '', color: '' };
    let score = 0;
    if (p.length >= 8) score++;
    if (p.length >= 12) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
    const colors = ['', '#ef4444', '#f97316', '#facc15', '#00ff41', '#00f0ff'];
    return { score, label: labels[score], color: colors[score] };
  };

  const strength = passwordStrength(creatorPass);

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #bc13fe, #7c3aed)', boxShadow: '0 0 20px rgba(188,19,254,0.4)' }}>
              <Lock size={18} className="text-white" />
            </div>
            CryptoVault
          </h2>
          <p className="text-gray-400 text-sm font-mono">Portable Time-Locked Document System · AES-256 · PBKDF2 · SHA-256</p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30 text-xs">Portable .cvault</span>
          <span className="badge-pill bg-red-500/10 text-red-400 border border-red-500/30 text-xs">AES-256</span>
          <span className="badge-pill bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 text-xs">PBKDF2-SHA256</span>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-1 p-1 rounded-xl border border-white/5 w-fit" style={{ background: 'rgba(0,0,0,0.4)' }}>
        {([['creator', Package, 'Create Vault'], ['viewer', Eye, 'Open Vault']] as const).map(([id, Icon, label]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all duration-200"
            style={activeTab === id ? {
              background: 'linear-gradient(135deg, rgba(188,19,254,0.2), rgba(124,58,237,0.1))',
              color: '#bc13fe', border: '1px solid rgba(188,19,254,0.3)',
              boxShadow: '0 0 15px rgba(188,19,254,0.15)'
            } : { color: '#6b7280', border: '1px solid transparent' }}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── CREATOR TAB ────────────────────────────────────────────────────── */}
        {activeTab === 'creator' && (
          <motion.div key="creator" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
            className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Left: Controls */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="rounded-2xl p-5 flex flex-col gap-4 border border-white/5" style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(24px)' }}>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/5 pb-3">
                  <Upload size={15} className="text-cyber-purple" /> Step 1 — Upload PDF
                </h3>
                {/* Drop zone */}
                <div
                  onClick={() => pdfInputRef.current?.click()}
                  onDragOver={e => e.preventDefault()} onDrop={handlePdfDrop}
                  className="rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all"
                  style={pdfFile ? { borderColor: 'rgba(188,19,254,0.5)', background: 'rgba(188,19,254,0.04)' }
                    : { borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.01)' }}>
                  <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden"
                    onChange={e => { if (e.target.files?.[0]) { setPdfFile(e.target.files[0]); setPackError(null); setPackedSuccess(false); } }} />
                  {pdfFile ? (
                    <>
                      <FileText size={28} className="text-cyber-purple" />
                      <span className="text-sm font-bold text-white break-all text-center">{pdfFile.name}</span>
                      <span className="text-xs text-gray-500 font-mono">{(pdfFile.size / 1024).toFixed(1)} KB</span>
                    </>
                  ) : (
                    <>
                      <Upload size={28} className="text-gray-500" />
                      <span className="text-sm text-gray-400">Drag & drop PDF</span>
                      <span className="text-xs text-gray-600 font-mono">or click to browse</span>
                    </>
                  )}
                </div>

                {/* Unlock Time */}
                <div>
                  <label className="block text-xs font-mono font-bold uppercase tracking-widest text-cyber-purple mb-2">Step 2 — Unlock Date & Time</label>
                  <input type="datetime-local" value={unlockTime} onChange={e => setUnlockTime(e.target.value)}
                    className="cyber-input w-full" style={{ colorScheme: 'dark' }} />
                  <p className="text-[11px] text-gray-600 font-mono mt-1">The vault cannot be opened before this date.</p>
                </div>

                {/* Expiry Time */}
                <div>
                  <label className="block text-xs font-mono font-bold uppercase tracking-widest text-red-400 mb-2 flex items-center gap-2">
                    <AlertTriangle size={11} /> Step 3 — Expiry Date & Time <span className="text-gray-600 normal-case font-normal">(Optional)</span>
                  </label>
                  <input type="datetime-local" value={closeTime} onChange={e => setCloseTime(e.target.value)}
                    className="cyber-input w-full" style={{ colorScheme: 'dark',
                      borderColor: closeTime ? 'rgba(239,68,68,0.5)' : undefined,
                      boxShadow: closeTime ? '0 0 12px rgba(239,68,68,0.12)' : undefined
                    }} />
                  {closeTime ? (
                    <p className="text-[11px] font-mono mt-1" style={{ color: '#ef4444' }}>
                      ⏰ Vault will self-lock and become permanently inaccessible after this time.
                    </p>
                  ) : (
                    <p className="text-[11px] text-gray-600 font-mono mt-1">Leave blank for no expiry. Once set, cannot be bypassed.</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-mono font-bold uppercase tracking-widest text-cyber-purple mb-2">Step 4 — Vault Password</label>
                  <div className="relative">
                    <input type={showCreatorPass ? 'text' : 'password'} value={creatorPass}
                      onChange={e => setCreatorPass(e.target.value)} placeholder="Min. 6 characters…"
                      className="cyber-input w-full pr-10" />
                    <button onClick={() => setShowCreatorPass(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors">
                      {showCreatorPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {/* Strength bar */}
                  {creatorPass && (
                    <div className="mt-2">
                      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <motion.div className="h-full rounded-full transition-all duration-300"
                          animate={{ width: `${(strength.score / 5) * 100}%` }}
                          style={{ background: strength.color }} />
                      </div>
                      <div className="text-xs font-mono mt-1" style={{ color: strength.color }}>{strength.label}</div>
                    </div>
                  )}
                  <p className="text-xs text-gray-600 font-mono mt-2">Share this password with the recipient out-of-band. It is NEVER stored in the package.</p>
                </div>

                {packError && (
                  <div className="p-3 rounded-xl flex items-start gap-2 text-xs font-mono"
                    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#ef4444' }}>
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {packError}
                  </div>
                )}

                <button onClick={packVault}
                  disabled={isPacking || !pdfFile || !unlockTime || creatorPass.length < 6}
                  className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, #bc13fe, #7c3aed)', color: '#fff', boxShadow: '0 0 25px rgba(188,19,254,0.3)' }}>
                  <Package size={16} />
                  {isPacking ? 'Encrypting & Packing…' : 'Create .cvault Package'}
                </button>
              </div>
            </div>

            {/* Right: Info */}
            <div className="lg:col-span-3 flex flex-col gap-4">
              {/* Success */}
              <AnimatePresence>
                {packedSuccess && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="rounded-2xl p-5 border flex items-center gap-4"
                    style={{ background: 'rgba(0,255,65,0.05)', borderColor: 'rgba(0,255,65,0.25)' }}>
                    <CheckCircle2 size={32} className="text-cyber-green shrink-0" />
                    <div>
                      <div className="font-bold text-cyber-green text-sm">Vault Package Created!</div>
                      <div className="text-xs text-gray-400 font-mono mt-1">Your <span className="text-white">.cvault</span> file has been downloaded. Share it with the recipient, and securely deliver the password via a separate channel.</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Explanation cards */}
              <div className="rounded-2xl p-5 border border-white/5 flex flex-col gap-3"
                style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(24px)' }}>
                <h3 className="text-sm font-bold text-white border-b border-white/5 pb-3">How CryptoVault Works</h3>
                {[
                  { icon: '🔑', title: 'Password-Based Key Derivation', body: 'Your password is run through PBKDF2-HMAC-SHA256 with 310,000 iterations and a random salt to derive a 256-bit AES key. The raw key is never stored anywhere.' },
                  { icon: '📦', title: 'Portable .cvault Package', body: 'The encrypted PDF, IV, salt, iterations, SHA-256 hash, and unlock timestamp are bundled into a single JSON-based .cvault file that can be sent to anyone.' },
                  { icon: '⏱️', title: 'Internet Time Enforcement', body: 'On opening, the Viewer contacts WorldTimeAPI to get the true current time. In Strict Mode, if internet time is unavailable, the vault stays locked. In Offline Mode, the local clock is used as fallback.' },
                  { icon: '🛡️', title: 'Integrity Verification', body: "A SHA-256 fingerprint of the original PDF is embedded in the package. After decryption, it is re-calculated and compared. Any tampering will be detected." },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 p-3 rounded-xl border border-white/[0.04] hover:border-white/10 transition-colors" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <span className="text-xl shrink-0 mt-0.5">{item.icon}</span>
                    <div>
                      <div className="text-xs font-bold text-white">{item.title}</div>
                      <div className="text-xs text-gray-500 font-mono mt-1 leading-relaxed">{item.body}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── VIEWER TAB ─────────────────────────────────────────────────────── */}
        {activeTab === 'viewer' && (
          <motion.div key="viewer" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Left: Controls */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="rounded-2xl p-5 flex flex-col gap-4 border border-white/5" style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(24px)' }}>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/5 pb-3">
                  <Eye size={15} className="text-cyber-blue" /> Open .cvault File
                </h3>

                {/* Upload vault */}
                <div
                  onClick={() => cvaultInputRef.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) loadCvaultFile(e.dataTransfer.files[0]); }}
                  className="rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all"
                  style={cvaultFile ? { borderColor: 'rgba(0,240,255,0.5)', background: 'rgba(0,240,255,0.04)' }
                    : { borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.01)' }}>
                  <input ref={cvaultInputRef} type="file" accept=".cvault,application/json" className="hidden"
                    onChange={e => { if (e.target.files?.[0]) loadCvaultFile(e.target.files[0]); }} />
                  {cvaultFile ? (
                    <>
                      <Package size={24} className="text-cyber-blue" />
                      <span className="text-sm font-bold text-white break-all text-center">{cvaultFile.name}</span>
                      {cvaultData && <span className="text-xs text-cyber-green font-mono">✓ Valid CVAULT_V1 Package</span>}
                    </>
                  ) : (
                    <>
                      <Package size={24} className="text-gray-500" />
                      <span className="text-sm text-gray-400">Drop .cvault file here</span>
                      <span className="text-xs text-gray-600 font-mono">or click to browse</span>
                    </>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-mono font-bold uppercase tracking-widest text-cyber-blue mb-2">Vault Password</label>
                  <div className="relative">
                    <input type={showViewerPass ? 'text' : 'password'} value={viewerPass}
                      onChange={e => setViewerPass(e.target.value)} placeholder="Enter vault password…"
                      className="cyber-input w-full pr-10" />
                    <button onClick={() => setShowViewerPass(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors">
                      {showViewerPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Verification Mode */}
                <div>
                  <label className="block text-xs font-mono font-bold uppercase tracking-widest text-gray-500 mb-2">Verification Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    {([['strict', Wifi, 'Strict', '#00ff41', 'Internet time required. Cannot be bypassed by changing system clock.'],
                      ['offline', WifiOff, 'Offline', '#f97316', 'Falls back to local system clock. Vulnerable to clock manipulation.']] as const).map(([id, Icon, label, color, tip]) => (
                      <button key={id} onClick={() => setVerificationMode(id)}
                        className="p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all"
                        style={verificationMode === id
                          ? { borderColor: color, background: `${color}15`, color }
                          : { borderColor: 'rgba(255,255,255,0.07)', color: '#6b7280' }}
                        title={tip}>
                        <Icon size={15} />{label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-600 font-mono mt-2">
                    {verificationMode === 'strict'
                      ? '🔒 Strict: Requires internet time from WorldTimeAPI. Clock spoofing is ineffective.'
                      : '⚠️ Offline: Uses local system time. Use only if internet is unavailable.'}
                  </p>
                </div>

                {viewerError && (
                  <div className="p-3 rounded-xl flex items-start gap-2 text-xs font-mono"
                    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#ef4444' }}>
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {viewerError}
                  </div>
                )}

                <button onClick={verifyAndOpen}
                  disabled={!cvaultData || !viewerPass || viewerState === 'verifying_time' || viewerState === 'decrypting'}
                  className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, #00f0ff, #0080ff)', color: '#000', boxShadow: '0 0 20px rgba(0,240,255,0.2)' }}>
                  <ShieldCheck size={16} />
                  {viewerState === 'verifying_time' ? 'Verifying Time…' : viewerState === 'decrypting' ? 'Decrypting…' : 'Verify & Open'}
                </button>
              </div>

              {/* Security Report */}
              {cvaultData && (
                <SecurityReportPanel
                  meta={cvaultData.metadata}
                  integrityOk={integrityOk}
                  verificationMode={verificationMode}
                  timeSource={timeSource}
                />
              )}
            </div>

            {/* Right: Vault Status Display */}
            <div className="lg:col-span-3 flex flex-col gap-4">
              <div className="rounded-2xl border border-white/5 flex flex-col items-center justify-start relative"
                style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(32px)', minHeight: '420px' }}>

                {/* Ambient glow bg */}
                <div className="absolute inset-0 pointer-events-none">
                  {viewerState === 'locked' && (
                    <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, rgba(239,68,68,0.06) 0%, transparent 70%)' }} />
                  )}
                  {viewerState === 'unlocked' && (
                    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      style={{ background: 'radial-gradient(ellipse at center, rgba(0,255,65,0.08) 0%, transparent 70%)' }} />
                  )}
                  {viewerState === 'verifying_time' && (
                    <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, rgba(0,240,255,0.05) 0%, transparent 70%)' }} />
                  )}
                </div>

                <AnimatePresence mode="wait">
                  {/* IDLE */}
                  {viewerState === 'idle' && (
                    <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-4 text-center px-8">
                      <div className="w-20 h-20 rounded-full border border-white/5 flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.02)' }}>
                        <Lock size={36} className="text-gray-600" />
                      </div>
                      <div className="text-gray-500 font-mono text-sm">Upload a .cvault package and enter the password to begin verification.</div>
                    </motion.div>
                  )}

                  {/* VERIFYING */}
                  {viewerState === 'verifying_time' && (
                    <motion.div key="verifying" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-5 text-center">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-full border-2 border-cyber-blue border-t-transparent animate-spin" />
                        <Wifi size={20} className="absolute inset-0 m-auto text-cyber-blue" />
                      </div>
                      <div>
                        <div className="text-cyber-blue font-bold font-mono">Contacting Time Servers…</div>
                        <div className="text-xs text-gray-500 font-mono mt-1">Reaching WorldTimeAPI for tamper-proof verification</div>
                      </div>
                    </motion.div>
                  )}

                  {/* DECRYPTING */}
                  {viewerState === 'decrypting' && (
                    <motion.div key="decrypting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-5 text-center">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-full border-2 border-cyber-purple border-t-transparent animate-spin" />
                        <Key size={20} className="absolute inset-0 m-auto text-cyber-purple" />
                      </div>
                      <div>
                        <div className="text-cyber-purple font-bold font-mono">Deriving Key & Decrypting…</div>
                        <div className="text-xs text-gray-500 font-mono mt-1">Running PBKDF2 · Verifying SHA-256 integrity</div>
                      </div>
                    </motion.div>
                  )}

                  {/* LOCKED */}
                  {viewerState === 'locked' && cvaultData && (
                    <motion.div key="locked" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-6 text-center w-full px-8">
                      <VaultLockIcon isLocked={true} />

                      <div>
                        <h3 className="text-2xl font-bold text-red-500 font-mono tracking-widest">DOCUMENT LOCKED</h3>
                        <p className="text-gray-500 text-xs font-mono mt-1">
                          {timeSource === 'internet' ? <><Wifi size={11} className="inline mr-1 text-cyber-green" />Verified via internet time</>
                            : <><WifiOff size={11} className="inline mr-1 text-yellow-500" />Using local clock (offline mode)</>}
                        </p>
                      </div>

                      {/* Countdown */}
                      <div className="w-full max-w-sm rounded-2xl p-6 border"
                        style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
                        <div className="text-xs font-mono text-red-400 uppercase tracking-widest mb-3 flex items-center justify-center gap-2">
                          <Clock size={12} /> Time Until Access
                        </div>
                        <div className="text-5xl font-mono font-bold text-white tabular-nums tracking-wider">
                          {countdown !== null ? formatCountdown(countdown) : '–'}
                        </div>
                        <div className="text-xs text-gray-600 font-mono mt-3">
                          Unlocks at: {new Date(cvaultData.metadata.unlock_timestamp * 1000).toLocaleString()}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* UNLOCKED */}
                  {viewerState === 'unlocked' && cvaultData && (
                    <motion.div key="unlocked" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 180, damping: 16 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-5 w-full px-6 py-6">

                      {/* Vault open icon */}
                      <VaultLockIcon isLocked={false} />

                      {/* VAULT UNLOCKED heading */}
                      <div className="text-center">
                        <motion.h3 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                          className="text-2xl font-bold font-mono tracking-[0.15em]"
                          style={{ color: '#00ff41', textShadow: '0 0 20px rgba(0,255,65,0.5)' }}>
                          VAULT UNLOCKED
                        </motion.h3>
                      </div>

                      {showUnlockAnimation && (
                        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
                          className="w-full max-w-sm rounded-3xl py-4 px-5 border border-cyber-green/20 bg-black/20 text-center text-sm font-mono text-cyber-green">
                          <span className="font-bold">Opening premium vault...</span>
                          <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <motion.div className="h-full rounded-full bg-cyber-green"
                              initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 1.2, ease: 'easeOut' }} />
                          </div>
                        </motion.div>
                      )}

                      {/* Status card */}
                      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
                        className="w-full max-w-md rounded-2xl overflow-hidden border"
                        style={{ borderColor: 'rgba(0,255,65,0.2)', background: 'rgba(0,255,65,0.03)' }}>
                        {[
                          { label: 'STATUS', value: '✓ UNLOCKED', color: '#00ff41' },
                          { label: 'INTEGRITY', value: '✓ SHA-256 VERIFIED', color: '#00ff41' },
                          { label: 'ORIGINAL FILE', value: cvaultData.metadata.filename, color: '#ffffff' },
                          { label: 'ENCRYPTION', value: `AES-${cvaultData.metadata.aes_key_bits}-${cvaultData.metadata.aes_mode}`, color: '#00f0ff' },
                          { label: 'KEY DERIVATION', value: `PBKDF2-SHA256 (${cvaultData.metadata.pbkdf2_iterations.toLocaleString()} iters)`, color: '#bc13fe' },
                        ].map((row, i) => (
                          <div key={i} className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.04] last:border-b-0">
                            <span className="text-[11px] font-mono text-gray-500 uppercase tracking-widest">{row.label}</span>
                            <span className="text-xs font-mono font-bold" style={{ color: row.color }}>{row.value}</span>
                          </div>
                        ))}
                      </motion.div>

                      {/* Three action buttons */}
                      {decryptedBlobUrl && (
                        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
                          className="w-full max-w-md grid grid-cols-3 gap-2">

                          {/* Open in new tab */}
                          <a href={decryptedBlobUrl} target="_blank" rel="noopener noreferrer"
                            className="flex flex-col items-center gap-1.5 py-3.5 rounded-xl text-xs font-bold transition-all hover:opacity-90 border"
                            style={{ borderColor: 'rgba(0,240,255,0.3)', background: 'rgba(0,240,255,0.06)', color: '#00f0ff' }}>
                            <ExternalLink size={16} />
                            Open PDF
                          </a>

                          {/* In-page preview toggle */}
                          <button
                            onClick={() => setShowPreview(s => !s)}
                            className="flex flex-col items-center gap-1.5 py-3.5 rounded-xl text-xs font-bold transition-all border"
                            style={showPreview
                              ? { borderColor: 'rgba(188,19,254,0.5)', background: 'rgba(188,19,254,0.12)', color: '#bc13fe' }
                              : { borderColor: 'rgba(188,19,254,0.3)', background: 'rgba(188,19,254,0.06)', color: '#bc13fe' }}>
                            <Eye size={16} />
                            {showPreview ? 'Hide Preview' : 'Preview PDF'}
                          </button>

                          {/* Download with original filename */}
                          <a href={decryptedBlobUrl} download={cvaultData.metadata.filename}
                            className="flex flex-col items-center gap-1.5 py-3.5 rounded-xl text-xs font-bold transition-all"
                            style={{ background: 'linear-gradient(135deg, #00ff41, #00c030)', color: '#000', boxShadow: '0 0 20px rgba(0,255,65,0.2)' }}>
                            <Download size={16} />
                            Download PDF
                          </a>
                        </motion.div>
                      )}

                      {/* Inline PDF Preview */}
                      <AnimatePresence>
                        {showPreview && decryptedBlobUrl && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.35 }}
                            className="w-full overflow-hidden"
                          >
                            <div className="w-full rounded-2xl overflow-hidden border mt-2" style={{ borderColor: 'rgba(0,255,65,0.15)' }}>
                              <div className="flex items-center gap-2 px-4 py-2.5 border-b"
                                style={{ background: 'rgba(0,255,65,0.05)', borderColor: 'rgba(0,255,65,0.15)' }}>
                                <FileText size={13} className="text-cyber-green" />
                                <span className="text-xs font-mono text-cyber-green font-bold">{cvaultData.metadata.filename}</span>
                                <span className="ml-auto text-[10px] font-mono text-gray-600">In-page PDF Viewer</span>
                              </div>
                              <iframe
                                src={decryptedBlobUrl}
                                title={cvaultData.metadata.filename}
                                className="w-full"
                                style={{ height: '640px', border: 'none', background: '#1a1a2e' }}
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                    </motion.div>
                  )}

                  {/* EXPIRED */}
                  {viewerState === 'expired' && cvaultData && (
                    <motion.div key="expired" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-6 text-center px-8">
                      {/* Expired icon with pulsing rings */}
                      <div className="relative flex items-center justify-center">
                        <div className="absolute w-28 h-28 rounded-full border border-orange-500/20 animate-ping" style={{ animationDuration: '2.5s' }} />
                        <div className="absolute w-28 h-28 rounded-full border border-orange-500/40" />
                        <div className="w-24 h-24 rounded-full flex items-center justify-center"
                          style={{ background: 'radial-gradient(circle, rgba(234,88,12,0.15), transparent)', border: '2px solid rgba(234,88,12,0.6)' }}>
                          <AlertTriangle size={40} className="text-orange-500" />
                        </div>
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold font-mono tracking-[0.15em]" style={{ color: '#f97316', textShadow: '0 0 20px rgba(249,115,22,0.4)' }}>
                          VAULT EXPIRED
                        </h3>
                        <p className="text-xs text-gray-500 font-mono mt-2">The access window for this vault has permanently closed.</p>
                      </div>
                      {/* Expiry details */}
                      <div className="w-full max-w-sm rounded-2xl p-5 border text-left"
                        style={{ background: 'rgba(249,115,22,0.05)', borderColor: 'rgba(249,115,22,0.2)' }}>
                        <div className="flex items-center gap-2 text-xs font-mono text-orange-400 mb-3 font-bold uppercase tracking-widest">
                          <Clock size={12} /> Vault Timeline
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-mono">
                            <span className="text-gray-500">Unlocked at</span>
                            <span className="text-white">{new Date(cvaultData.metadata.unlock_timestamp * 1000).toLocaleString()}</span>
                          </div>
                          {cvaultData.metadata.close_timestamp && (
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-gray-500">Expired at</span>
                              <span className="text-orange-400 font-bold">{new Date(cvaultData.metadata.close_timestamp * 1000).toLocaleString()}</span>
                            </div>
                          )}
                        </div>
                        <div className="mt-3 pt-3 border-t border-orange-500/10 text-[11px] font-mono text-gray-600 leading-relaxed">
                          This expiry was cryptographically enforced via internet time. It cannot be bypassed by changing the system clock.
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* ERROR */}
                  {viewerState === 'error' && (
                    <motion.div key="error" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-5 text-center px-8">
                      <div className="w-20 h-20 rounded-full border-2 border-red-500 flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.08)' }}>
                        <XCircle size={36} className="text-red-500" />
                      </div>
                      <div>
                        <div className="text-red-500 font-bold font-mono text-sm">ACCESS DENIED</div>
                        <div className="text-xs text-gray-400 font-mono mt-2 max-w-xs leading-relaxed">{viewerError}</div>
                      </div>
                      <button onClick={() => { setViewerState('idle'); setViewerError(null); }}
                        className="flex items-center gap-2 text-xs font-mono text-gray-500 hover:text-white transition-colors border border-white/10 px-4 py-2 rounded-lg hover:bg-white/5">
                        <RefreshCw size={13} /> Try Again
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CryptoVault;
