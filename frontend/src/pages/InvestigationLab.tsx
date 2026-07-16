import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, KeyRound, ShieldCheck,
  RotateCcw, AlertTriangle, ExternalLink,
  FileSearch, Activity, Hash, Binary, Layers,
  ClipboardCopy, FlaskConical, ChevronDown, Sparkles,
  ChevronRight, Key, BarChart2, Info, Shuffle, TrendingDown, CheckCircle, XCircle, MinusCircle
} from 'lucide-react';

import axios from 'axios';
import { Link } from 'react-router-dom';
import AttackLog, { type LogEntry } from '../components/ui/AttackLog';
import ConfidenceBar from '../components/ui/ConfidenceBar';
import AICyberAnalyst from '../components/ui/AICyberAnalyst';
import InvestigationGraph from '../components/ui/InvestigationGraph';
import ForensicReport from '../components/ui/ForensicReport';
import { PlayCircle, FileText as FileTextIcon } from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

interface Metrics {
  length: number;
  unique_letters: number;
  entropy: number;
  ic: number;
  repeated_bigrams: string[];
  repeated_trigrams: string[];
  has_j: boolean;
  even_length: boolean;
  friedman_key_estimate: number;
}

interface AttackRec {
  name: string;
  method: string;
  success_rate: string;
  complexity: string;
  auto_executable: boolean;
  lab_tab: string;
}

interface AutoAttack {
  executed: boolean;
  result: string | null;
  shift: number | null;
  confidence: number;
  ai_reasoning?: string;
  all_candidates?: any[];
  method?: string;
  vigenere_key?: string;
  vigenere_candidates?: any[];
  kasiski?: any;
  estimated_key_length?: number;
  warning?: string;
}

interface InvestigationResult {
  metrics: Metrics;
  histogram: any[];
  frequencies: any[];
  caesar_shift: number;
  caesar_chi_score: number;
  caesar_plaintext: string;
  all_shift_chis: number[];
  top_bigrams: { bigram: string; count: number }[];
  cipher_scores: Record<string, number>;
  reasoning: string[];
  all_reasonings: Record<string, string[]>;
  top_cipher: string;
  top_confidence: number;
  attack_recommendation: AttackRec;
  auto_attack: AutoAttack;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const CIPHER_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  caesar:        { label: 'Caesar Cipher',            color: '#00f0ff', icon: <KeyRound size={13} /> },
  monoalphabetic:{ label: 'Monoalphabetic Sub.',      color: '#00ff41', icon: <Hash size={13} /> },
  playfair:      { label: 'Playfair Cipher',          color: '#bc13fe', icon: <Layers size={13} /> },
  hill:          { label: 'Hill Cipher',              color: '#3b82f6', icon: <Binary size={13} /> },
  vigenere:      { label: 'Vigenère Cipher',          color: '#facc15', icon: <Activity size={13} /> },
  transposition: { label: 'Transposition Cipher',     color: '#f97316', icon: <Shuffle size={13} /> },
  unknown:       { label: 'Unknown / Unclassified',   color: '#6b7280', icon: <AlertTriangle size={13} /> },
};

const SUCCESS_COLORS: Record<string, string> = {
  'Very High': '#00ff41',
  'High (long texts)': '#a3e635',
  'High (with pairs)': '#a3e635',
  'High': '#a3e635',
  'Medium': '#facc15',
  'Unknown': '#6b7280',
};

// English letter frequencies for reference bars
const ENGLISH_FREQ: Record<string, number> = {
  A: 8.2, B: 1.5, C: 2.8, D: 4.3, E: 12.7,
  F: 2.2, G: 2.0, H: 6.1, I: 7.0, J: 0.2,
  K: 0.8, L: 4.0, M: 2.4, N: 6.7, O: 7.5,
  P: 1.9, Q: 0.1, R: 6.0, S: 6.3, T: 9.1,
  U: 2.8, V: 1.0, W: 2.3, X: 0.1, Y: 2.0, Z: 0.1,
};

// Sample ciphertexts for quick testing
const SAMPLES = [
  {
    label: 'Caesar',
    color: '#00f0ff',
    text: 'NGGNPXNGQNJA',
    desc: 'Shift 13'
  },
  {
    label: 'Vigenère',
    color: '#facc15',
    text: 'DIZREPMZTBCGQARYXEHBELQTEZRFZVYI',
    desc: 'Key: LEMON'
  },
  {
    label: 'Playfair',
    color: '#bc13fe',
    text: 'BMODZBXDNABEKUDMUIXMMOUVIF',
    desc: 'Key: PLAYFAIR'
  },
  {
    label: 'Mono',
    color: '#00ff41',
    text: 'YTOZEKTRTPOGXRJTBTOEYEXEKTOXREKTROMQEESTGPTSZ',
    desc: 'Substitution'
  },
  {
    label: 'Hill',
    color: '#3b82f6',
    text: 'LNSHDLEWMTRW',
    desc: '2×2 matrix'
  },
  {
    label: 'Rail Fence',
    color: '#f97316',
    // "WEAREDISCOVEREDFLEEATONCE" railed with 3 rails
    text: 'WECRLTEERDSOEEFEAABORADICVNE',
    desc: '3 rails'
  },
];

// ─── Sub-components ──────────────────────────────────────────────────────────

// Metric card
const MetricCard = ({ label, value, sub, color = '#00f0ff' }: { label: string; value: string | number; sub?: string; color?: string }) => (
  <div className="glass-card p-3 flex flex-col gap-0.5">
    <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">{label}</div>
    <div className="text-lg font-bold font-mono" style={{ color }}>{value}</div>
    {sub && <div className="text-[9px] font-mono text-gray-500">{sub}</div>}
  </div>
);

// Cipher score row
const CipherScoreRow = ({ cipher, score, isTop, reasoning }: { cipher: string; score: number; isTop: boolean; reasoning: string[] }) => {
  const meta = CIPHER_META[cipher] ?? { label: cipher, color: '#6b7280', icon: null };
  const [expanded, setExpanded] = useState(false);
  return (
    <div>
      <div
        className={`flex items-center gap-3 py-2 px-3 rounded-xl transition-all cursor-pointer ${isTop ? 'border border-white/10' : ''}`}
        style={{ background: isTop ? `${meta.color}08` : 'transparent' }}
        onClick={() => reasoning.length > 0 && setExpanded(e => !e)}
      >
        <div className="w-36 flex items-center gap-2 shrink-0">
          <span style={{ color: meta.color }}>{meta.icon}</span>
          <span className="text-[11px] font-mono font-bold truncate" style={{ color: isTop ? meta.color : '#666' }}>
            {meta.label}
          </span>
        </div>
        <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: meta.color }}
            initial={{ width: '0%' }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
          />
        </div>
        <div className="w-10 text-right">
          <span className="text-xs font-mono font-bold" style={{ color: isTop ? meta.color : '#555' }}>
            {score}%
          </span>
        </div>
        {isTop && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[9px] font-mono font-bold px-2 py-0.5 rounded border shrink-0"
            style={{ color: meta.color, borderColor: `${meta.color}40`, background: `${meta.color}10` }}
          >
            LIKELY
          </motion.span>
        )}
        {reasoning.length > 0 && (
          <ChevronDown
            size={12}
            className="text-gray-600 shrink-0 transition-transform"
            style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        )}
      </div>
      <AnimatePresence>
        {expanded && reasoning.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-3 mb-1 overflow-hidden"
          >
            <ul className="bg-black/20 border border-white/5 rounded-lg px-3 py-2 space-y-1">
              {reasoning.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-[10px] font-mono text-gray-400">
                  <ChevronRight size={10} className="mt-0.5 shrink-0" style={{ color: meta.color }} />
                  {r}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Dual-bar Frequency histogram (ciphertext + English reference)
const FreqHistogram = ({ data }: { data: any[] }) => {
  const max = Math.max(...data.map((d: any) => d.percentage || 0), 1);
  const engMax = Math.max(...Object.values(ENGLISH_FREQ));
  return (
    <div>
      <div className="flex items-end gap-[3px] h-20">
        {data.map((d: any) => {
          const eng = ENGLISH_FREQ[d.letter] ?? 0;
          const cipherH = Math.max(2, (d.percentage / max) * 64);
          const engH = Math.max(2, (eng / engMax) * 64);
          return (
            <div key={d.letter} className="flex-1 flex flex-col items-center gap-0" style={{ position: 'relative' }}>
              <div className="w-full flex items-end gap-[1px]" style={{ height: '64px' }}>
                {/* English reference bar */}
                <motion.div
                  className="flex-1 rounded-t-sm min-h-[2px]"
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.4, delay: d.letter.charCodeAt(0) * 0.005 }}
                  style={{
                    transformOrigin: 'bottom',
                    height: `${engH}px`,
                    background: 'rgba(250,204,21,0.25)',
                    alignSelf: 'flex-end',
                  }}
                  title={`${d.letter} English: ${eng}%`}
                />
                {/* Ciphertext bar */}
                <motion.div
                  className="flex-1 rounded-t-sm min-h-[2px]"
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.5, delay: d.letter.charCodeAt(0) * 0.008 }}
                  style={{
                    transformOrigin: 'bottom',
                    height: `${cipherH}px`,
                    background: d.count > 0
                      ? `rgba(0, 240, 255, ${0.3 + (d.percentage / max) * 0.7})`
                      : 'rgba(255,255,255,0.04)',
                    alignSelf: 'flex-end',
                  }}
                  title={`${d.letter}: ${d.percentage}%`}
                />
              </div>
              <span className="text-[7px] font-mono text-gray-600">{d.letter}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-3 text-[9px] font-mono">
        <div className="flex items-center gap-1.5 text-gray-500">
          <div className="w-3 h-1.5 rounded-sm bg-cyber-blue/60" />
          <span>Ciphertext</span>
        </div>
        <div className="flex items-center gap-1.5 text-gray-500">
          <div className="w-3 h-1.5 rounded-sm bg-yellow-400/40" />
          <span>English reference</span>
        </div>
      </div>
    </div>
  );
};

// Caesar all-candidates table
const CaesarCandidatesTable = ({ candidates }: { candidates: any[] }) => (
  <div className="space-y-1 mt-3">
    <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest mb-2">Top Shift Candidates</div>
    {candidates.slice(0, 5).map((c, i) => (
      <div key={i} className={`flex items-center gap-3 px-3 py-1.5 rounded-lg text-[10px] font-mono ${i === 0 ? 'bg-cyber-blue/10 border border-cyber-blue/20' : 'bg-white/3'}`}>
        <span className="w-5 text-gray-600">#{i + 1}</span>
        <span className="w-12 font-bold" style={{ color: i === 0 ? '#00f0ff' : '#666' }}>Shift {c.shift}</span>
        <span className="flex-1 truncate text-gray-400">{c.plaintext?.slice(0, 30)}{(c.plaintext?.length ?? 0) > 30 ? '…' : ''}</span>
        <span style={{ color: i === 0 ? '#00ff41' : '#555' }}>{c.confidence ?? c.fitness ?? 0}%</span>
      </div>
    ))}
  </div>
);

// ── Chi-shift Heatmap ──────────────────────────────────────────────────────────
const ChiHeatmap = ({ chis, bestShift }: { chis: number[]; bestShift: number }) => {
  if (!chis || chis.length === 0) return null;
  const max = Math.max(...chis);
  const min = Math.min(...chis);
  const range = max - min || 1;
  return (
    <div>
      <div className="flex items-end gap-[2px] h-16">
        {chis.map((v, i) => {
          const isWinner = i === bestShift;
          const heightPct = 10 + ((max - v) / range) * 90; // invert: lower chi = taller bar
          return (
            <motion.div
              key={i}
              className="flex-1 flex flex-col items-center gap-0"
              title={`Shift ${i}: χ²=${v}`}
            >
              <motion.div
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.4, delay: i * 0.015 }}
                style={{
                  transformOrigin: 'bottom',
                  height: `${heightPct}%`,
                  background: isWinner
                    ? '#00ff41'
                    : v < 60
                    ? 'rgba(0,240,255,0.4)'
                    : 'rgba(239,68,68,0.25)',
                  borderRadius: '2px 2px 0 0',
                  width: '100%',
                  boxShadow: isWinner ? '0 0 8px #00ff41' : 'none',
                }}
              />
            </motion.div>
          );
        })}
      </div>
      <div className="flex justify-between text-[7px] font-mono text-gray-700 mt-1">
        {Array.from({ length: 26 }, (_, i) => (
          <span key={i} style={{ color: i === bestShift ? '#00ff41' : undefined }}>{i}</span>
        ))}
      </div>
      <div className="flex items-center gap-4 mt-2 text-[9px] font-mono">
        <div className="flex items-center gap-1.5 text-gray-500">
          <div className="w-3 h-1.5 rounded-sm" style={{ background: '#00ff41' }} />
          <span>Best shift (χ²={chis[bestShift]?.toFixed(1)})</span>
        </div>
        <div className="flex items-center gap-1.5 text-gray-500">
          <div className="w-3 h-1.5 rounded-sm bg-cyber-blue/50" />
          <span>English-like</span>
        </div>
        <div className="flex items-center gap-1.5 text-gray-500">
          <div className="w-3 h-1.5 rounded-sm bg-red-400/40" />
          <span>Non-English</span>
        </div>
      </div>
    </div>
  );
};

// ── Signal Banner ──────────────────────────────────────────────────────────────
const SignalBanner = ({ scores }: { scores: Record<string, number> }) => {
  const BANNER_ITEMS = [
    { key: 'caesar',        label: 'Shift Cipher',     color: '#00f0ff', icon: <KeyRound size={14} /> },
    { key: 'vigenere',      label: 'Polyalphabetic',   color: '#facc15', icon: <Activity size={14} /> },
    { key: 'monoalphabetic',label: 'Monoalphabetic',   color: '#00ff41', icon: <Hash size={14} /> },
    { key: 'transposition', label: 'Transposition',    color: '#f97316', icon: <Shuffle size={14} /> },
    { key: 'playfair',      label: 'Playfair',         color: '#bc13fe', icon: <Layers size={14} /> },
  ];
  return (
    <div className="grid grid-cols-5 gap-2">
      {BANNER_ITEMS.map(item => {
        const score = scores[item.key] ?? 0;
        const intensity = score >= 60 ? 'high' : score >= 30 ? 'mid' : 'low';
        return (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: BANNER_ITEMS.indexOf(item) * 0.05 }}
            className="flex flex-col items-center gap-1 p-2 rounded-xl border text-center"
            style={{
              borderColor: intensity === 'high' ? item.color : intensity === 'mid' ? `${item.color}40` : 'rgba(255,255,255,0.05)',
              background: intensity === 'high' ? `${item.color}10` : 'transparent',
              boxShadow: intensity === 'high' ? `0 0 16px ${item.color}18` : 'none',
            }}
          >
            <span style={{ color: intensity !== 'low' ? item.color : '#555' }}>{item.icon}</span>
            <span className="text-[8px] font-mono text-gray-500 leading-none">{item.label}</span>
            <span
              className="text-base font-bold font-mono leading-none"
              style={{ color: intensity === 'high' ? item.color : intensity === 'mid' ? item.color : '#444' }}
            >
              {score}%
            </span>
            <div className="w-full h-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: item.color }}
                initial={{ width: '0%' }}
                animate={{ width: `${score}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

// ── Bigram Table ───────────────────────────────────────────────────────────────
const BigramTable = ({ bigrams }: { bigrams: { bigram: string; count: number }[] }) => {
  if (!bigrams || bigrams.length === 0) return (
    <div className="text-[10px] font-mono text-gray-600">No repeated bigrams found.</div>
  );
  const maxCount = bigrams[0]?.count ?? 1;
  return (
    <div className="space-y-1">
      {bigrams.slice(0, 8).map((b, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-6 text-[9px] font-mono text-gray-600">#{i + 1}</span>
          <span className="w-8 font-bold font-mono text-xs" style={{ color: i === 0 ? '#bc13fe' : '#aaa' }}>{b.bigram}</span>
          <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: i === 0 ? '#bc13fe' : 'rgba(188,19,254,0.35)' }}
              initial={{ width: '0%' }}
              animate={{ width: `${(b.count / maxCount) * 100}%` }}
              transition={{ duration: 0.6, delay: i * 0.05 }}
            />
          </div>
          <span className="text-[9px] font-mono text-gray-500 w-10 text-right">×{b.count}</span>
        </div>
      ))}
    </div>
  );
};


// Vigenère result panel
const VigenereResultPanel = ({ autoAttack }: { autoAttack: AutoAttack }) => {
  if (!autoAttack.executed || !autoAttack.result) return null;
  const key = autoAttack.vigenere_key ?? '?';
  const candidates = autoAttack.vigenere_candidates ?? [];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card p-5 space-y-4"
      style={{ borderColor: 'rgba(250,204,21,0.25)', boxShadow: '0 0 30px rgba(250,204,21,0.05)' }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-yellow-400" />
          <span className="text-yellow-400 font-bold text-sm font-mono">VIGENÈRE DECRYPTION</span>
        </div>
        <div className="flex items-center gap-2">
          <Key size={13} className="text-yellow-400/60" />
          <span className="text-[11px] font-mono text-yellow-300 font-bold bg-yellow-400/10 px-2 py-0.5 rounded border border-yellow-400/20">
            KEY: {key}
          </span>
        </div>
      </div>

      <div className="p-4 bg-black/30 rounded-xl border border-yellow-400/15">
        <div className="text-[9px] font-mono text-gray-600 uppercase mb-1">Recovered Plaintext</div>
        <p className="text-white font-mono text-sm break-all leading-relaxed">{autoAttack.result}</p>
      </div>

      {autoAttack.warning && (
        <div className="flex items-start gap-2 p-3 bg-yellow-400/5 border border-yellow-400/20 rounded-lg text-[10px] font-mono text-yellow-300">
          <AlertTriangle size={12} className="mt-0.5 shrink-0" />
          {autoAttack.warning}
        </div>
      )}

      {candidates.length > 0 && (
        <div>
          <div className="text-[9px] font-mono text-gray-600 uppercase mb-2">Key Candidates Evaluated</div>
          <div className="space-y-1">
            {candidates.slice(0, 4).map((c: any, i: number) => (
              <div key={i} className={`flex items-center gap-3 px-3 py-1.5 rounded-lg text-[10px] font-mono ${i === 0 ? 'bg-yellow-400/8 border border-yellow-400/20' : 'bg-white/3'}`}>
                <span className="w-5 text-gray-600">#{i + 1}</span>
                <span className="w-14 font-bold" style={{ color: i === 0 ? '#facc15' : '#666' }}>KEY: {c.key}</span>
                <span className="w-8 text-gray-500">L={c.length}</span>
                <span className="flex-1 truncate text-gray-400">{c.plaintext?.slice(0, 25)}{(c.plaintext?.length ?? 0) > 25 ? '…' : ''}</span>
                <span style={{ color: i === 0 ? '#00ff41' : '#555' }}>{c.confidence ?? 0}%</span>
              </div>
            ))}
          </div>
        </div>
      )}



      <ConfidenceBar score={autoAttack.confidence} label="Decryption Confidence" />
    </motion.div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────

const InvestigationLab = () => {
  const [ciphertext, setCiphertext] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<InvestigationResult | null>(null);
  const [pipelineStage, setPipelineStage] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAllReasoning, setShowAllReasoning] = useState(false);
  const logIdRef = useRef(0);

  const copyCiphertext = () => {
    if (!result) return;
    navigator.clipboard.writeText(ciphertext).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const replayAttack = async () => {
    if (!result || isAnalyzing) return;
    setIsAnalyzing(true);
    setPipelineStage(0);
    setLogs([]);
    addLog('--- REPLAY MODE ENGAGED ---', 'system');

    setPipelineStage(1);
    await delay(400);
    setPipelineStage(2);
    await delay(350);
    setPipelineStage(3);
    await delay(300);
    addLog(`Top Cipher: ${result.top_cipher} (${result.top_confidence}%)`, 'info');
    setPipelineStage(4);
    await delay(300);
    setPipelineStage(5);
    addLog(`Replay complete.`, 'success');

    setIsAnalyzing(false);
  };

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    logIdRef.current++;
    setLogs(prev => [...prev, {
      id: `${logIdRef.current}-${Date.now()}`,
      message,
      type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
    }]);
  }, []);

  const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

  const analyze = async () => {
    if (!ciphertext.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    setResult(null);
    setLogs([]);
    setPipelineStage(0);

    // ── Stage 1: Collect ──
    addLog('Investigation session started.', 'system');
    addLog(`Target ciphertext: "${ciphertext.trim().slice(0, 50)}${ciphertext.length > 50 ? '...' : ''}"`, 'info');
    addLog(`Length: ${ciphertext.replace(/[^a-zA-Z]/g, '').length} alpha chars`, 'info');
    setPipelineStage(1);
    await delay(400);

    // ── Stage 2: Analyze ──
    addLog('Computing entropy, Index of Coincidence, n-gram frequency...', 'system');
    setPipelineStage(2);
    await delay(350);

    // ── Stage 3: Detect ──
    addLog('Running cipher detection algorithm v2...', 'system');
    addLog('Scoring: Caesar / Monoalphabetic / Playfair / Hill / Vigenère', 'info');
    setPipelineStage(3);
    await delay(300);

    try {
      const response = await axios.post('http://localhost:5000/api/investigate', {
        ciphertext: ciphertext.trim(),
      });
      const data: InvestigationResult = response.data;

      // Log detection results
      const top = data.top_cipher.charAt(0).toUpperCase() + data.top_cipher.slice(1);
      addLog(`IoC = ${data.metrics.ic} (English ≈ 0.065, Random ≈ 0.038)`, 'info');
      addLog(`Entropy = ${data.metrics.entropy} bits`, 'info');
      addLog(`Chi-squared = ${data.caesar_chi_score} @ shift ${data.caesar_shift}`, 'info');
      addLog(`Friedman key estimate = ${data.metrics.friedman_key_estimate}`, 'info');
      if (data.metrics.repeated_bigrams.length > 0) {
        addLog(`Repeated bigrams: ${data.metrics.repeated_bigrams.join(', ')}`, 'warning');
      }
      if (data.metrics.repeated_trigrams.length > 0) {
        addLog(`Repeated trigrams: ${data.metrics.repeated_trigrams.join(', ')} — Kasiski positive`, 'warning');
      }
      if (!data.metrics.has_j) {
        addLog(`Letter J absent — consistent with Playfair cipher`, 'info');
      }
      addLog(`Detection result: ${top} (${data.top_confidence}% confidence)`, 'success');

      // Log all cipher scores
      const sortedScores = Object.entries(data.cipher_scores).sort((a, b) => b[1] - a[1]);
      sortedScores.forEach(([c, s]) => {
        if (c !== 'unknown') addLog(`  ${c}: ${s}%`, 'info');
      });

      // ── Stage 4: Attack ──
      setPipelineStage(4);
      await delay(300);
      addLog(`Attack recommendation: ${data.attack_recommendation.name}`, 'system');
      addLog(`Expected success: ${data.attack_recommendation.success_rate}`, 'info');

      if (data.auto_attack.executed) {
        const method = data.auto_attack.method ?? 'auto';
        if (method === 'caesar_brute_force') {
          addLog('Auto-executing Caesar brute force...', 'warning');
          await delay(250);
          addLog(`Shift ${data.auto_attack.shift} identified via chi-squared scoring.`, 'success');
        } else if (method === 'vigenere_kasiski') {
          addLog('Auto-executing Vigenère Kasiski+IC analysis...', 'warning');
          await delay(250);
          addLog(`Key "${data.auto_attack.vigenere_key}" recovered. Key length: ${data.auto_attack.estimated_key_length}`, 'success');
        } else if (method === 'frequency_map') {
          addLog('Auto-executing monoalphabetic frequency mapping...', 'warning');
          await delay(250);
          addLog('Frequency map substitution applied.', 'success');
        }
      } else {
        addLog('Auto-attack not available for this cipher family.', 'warning');
        addLog(`→ Continue in Crypto Lab [${data.attack_recommendation.lab_tab}] tab`, 'info');
      }

      // ── Stage 5: Recover ──
      setPipelineStage(5);
      await delay(300);

      if (data.auto_attack.executed && data.auto_attack.result) {
        addLog(`Recovered: "${data.auto_attack.result.slice(0, 60)}${data.auto_attack.result.length > 60 ? '...' : ''}"`, 'success');
        addLog(`Confidence: ${data.auto_attack.confidence}%`, 'success');
      } else {
        addLog('Manual attack required — see recommendation panel.', 'warning');
      }

      addLog('Investigation complete.', 'success');
      setResult(data);
    } catch (err: any) {
      addLog(`Investigation failed: ${err?.response?.data?.error || err.message}`, 'error');
      setPipelineStage(0);
    }

    setIsAnalyzing(false);
  };

  const reset = () => {
    setCiphertext('');
    setResult(null);
    setLogs([]);
    setPipelineStage(0);
    setShowAllReasoning(false);
  };

  const topMeta = result ? (CIPHER_META[result.top_cipher] ?? CIPHER_META['unknown']) : null;
  const sortedScores = result
    ? Object.entries(result.cipher_scores).sort((a, b) => b[1] - a[1])
    : [];

  const isVigenereResult = result?.auto_attack?.method === 'vigenere_kasiski';
  const isCaesarResult = result?.auto_attack?.method === 'caesar_brute_force';
  const isMonoResult = result?.auto_attack?.method === 'frequency_map';

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* ── Page Header ── */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-cyber-blue/10 border border-cyber-blue/30 flex items-center justify-center">
              <FileSearch size={18} className="text-cyber-blue" />
            </div>
            Unknown Cipher Investigation Lab
          </h2>
          <p className="text-gray-500 text-sm font-mono">
            Paste unknown ciphertext · automated cipher detection · auto-attack execution
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/30">6 Phases</span>
          <span className="badge-pill bg-white/5 text-gray-400 border border-white/10">IoC · Entropy · χ²</span>
          <span className="badge-pill bg-cyber-green/10 text-cyber-green border border-cyber-green/30">Auto-Attack</span>
          <span className="badge-pill bg-yellow-400/10 text-yellow-400 border border-yellow-400/30">Vigenère+</span>
        </div>
      </div>

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* ── Left column: Input + Results ── */}
        <div className="xl:col-span-2 flex flex-col gap-5">

          {/* Sample ciphertexts */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[9px] font-mono text-gray-600 uppercase tracking-widest">
              <FlaskConical size={10} /> Quick Samples:
            </div>
            {SAMPLES.map(s => (
              <motion.button
                key={s.label}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => { setCiphertext(s.text); setResult(null); setLogs([]); setPipelineStage(0); }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[9px] font-mono font-bold transition-all"
                style={{ borderColor: `${s.color}30`, color: s.color, background: `${s.color}08` }}>
                <Sparkles size={9} /> {s.label}
                <span className="text-gray-600 font-normal">{s.desc}</span>
              </motion.button>
            ))}
          </div>

          {/* Input panel */}
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-cyber-blue animate-pulse" />
              <label className="text-xs font-mono font-bold text-cyber-blue uppercase tracking-widest">
                Unknown Ciphertext
              </label>
              <span className="ml-auto text-[9px] font-mono text-gray-600">
                {ciphertext.replace(/[^a-zA-Z]/g, '').length} alpha chars
              </span>
            </div>
            <textarea
              value={ciphertext}
              onChange={e => setCiphertext(e.target.value)}
              disabled={isAnalyzing}
              className="cyber-input w-full h-24 resize-none font-mono text-sm"
              placeholder="Paste ciphertext here — e.g. WKHTXLFNEURZQIRAMXPSVRYHUWKHODCBGRJ"
            />
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={analyze}
                disabled={!ciphertext.trim() || isAnalyzing}
                className="cyber-btn-primary flex-1 py-2.5 text-sm min-w-[140px]"
              >
                {isAnalyzing ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                      className="w-4 h-4 border-2 border-cyber-blue border-t-transparent rounded-full"
                    />
                    Investigating...
                  </>
                ) : (
                  <><Search size={15} /> Analyze Ciphertext</>
                )}
              </button>
              <button onClick={reset} disabled={isAnalyzing} className="cyber-btn-ghost px-4 py-2.5">
                <RotateCcw size={15} /> Reset
              </button>
              {result && (
                <>
                  <button onClick={replayAttack} disabled={isAnalyzing} className="cyber-btn-ghost px-3 py-2.5 text-cyber-blue border-cyber-blue/30 hover:bg-cyber-blue/10">
                    <PlayCircle size={15} /> Replay
                  </button>
                  <button onClick={copyCiphertext} className="cyber-btn-ghost px-3 py-2.5 text-gray-400 border-white/10 hover:bg-white/5">
                    <ClipboardCopy size={15} />{copied ? ' Copied!' : ''}
                  </button>
                  <button onClick={() => setShowReport(true)} disabled={isAnalyzing} className="cyber-btn-ghost px-3 py-2.5 text-cyber-purple border-cyber-purple/30 hover:bg-cyber-purple/10">
                    <FileTextIcon size={15} /> Report
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Pipeline */}
          <InvestigationGraph stage={pipelineStage} result={result} />

          {/* Phase 1 — Metrics */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col gap-5"
              >
                {/* Signal Banner */}
                <div>
                  <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-cyber-blue animate-pulse" />
                    Quick Signal Overview
                  </div>
                  <SignalBanner scores={result.cipher_scores} />
                </div>

                {/* Metric cards */}
                <div>
                  <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-cyber-blue" />
                    Phase 1 — Preliminary Analysis
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MetricCard label="Length" value={result.metrics.length} sub="alpha chars" color="#00f0ff" />
                    <MetricCard label="Unique Letters" value={result.metrics.unique_letters} sub={`of 26`} color="#bc13fe" />
                    <MetricCard
                      label="Entropy"
                      value={result.metrics.entropy}
                      sub="bits (random ≈ 4.7)"
                      color={result.metrics.entropy > 4.0 ? '#facc15' : '#00ff41'}
                    />
                    <MetricCard
                      label="Index of Coincidence"
                      value={result.metrics.ic}
                      sub="Eng≈0.065, Rand≈0.038"
                      color={result.metrics.ic > 0.055 ? '#00ff41' : result.metrics.ic > 0.042 ? '#facc15' : '#ef4444'}
                    />
                  </div>

                  {/* Secondary metrics row */}
                  <div className="grid grid-cols-3 gap-3 mt-3">
                    <MetricCard
                      label="Friedman Key Est."
                      value={result.metrics.friedman_key_estimate}
                      sub={result.metrics.friedman_key_estimate <= 2 ? 'monoalphabetic' : result.metrics.friedman_key_estimate >= 8 ? 'long key / OTP' : 'poly key hint'}
                      color={result.metrics.friedman_key_estimate <= 2 ? '#00ff41' : '#facc15'}
                    />
                    <MetricCard
                      label="J Present"
                      value={result.metrics.has_j ? 'YES' : 'NO'}
                      sub={result.metrics.has_j ? 'Playfair less likely' : 'Playfair indicator'}
                      color={result.metrics.has_j ? '#6b7280' : '#bc13fe'}
                    />
                    <MetricCard
                      label="Even Length"
                      value={result.metrics.even_length ? 'YES' : 'NO'}
                      sub={result.metrics.even_length ? 'Playfair / Hill indicator' : 'Not even — rules out Playfair'}
                      color={result.metrics.even_length ? '#bc13fe' : '#6b7280'}
                    />
                  </div>

                  {/* N-grams */}
                  {(result.metrics.repeated_bigrams.length > 0 || result.metrics.repeated_trigrams.length > 0) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {result.metrics.repeated_bigrams.map(bg => (
                        <span key={bg} className="px-2 py-1 rounded-lg bg-cyber-blue/8 border border-cyber-blue/20 text-[10px] font-mono text-cyber-blue">
                          bigram: {bg}
                        </span>
                      ))}
                      {result.metrics.repeated_trigrams.map(tg => (
                        <span key={tg} className="px-2 py-1 rounded-lg bg-cyber-purple/8 border border-cyber-purple/20 text-[10px] font-mono text-cyber-purple flex items-center gap-1">
                          <Activity size={9} /> trigram: {tg}
                        </span>
                      ))}
                      {result.metrics.repeated_trigrams.length >= 2 && (
                        <span className="px-2 py-1 rounded-lg bg-yellow-400/8 border border-yellow-400/20 text-[10px] font-mono text-yellow-400">
                          Kasiski positive ✓
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Phase 2 — Frequency histogram + Chi heatmap */}
                <div>
                  <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-cyber-purple" />
                    Phase 2 — Letter Frequency Distribution
                  </div>
                  <div className="glass-card p-4 space-y-5">
                    <FreqHistogram data={result.histogram} />
                    <div className="flex justify-between mt-2 text-[9px] font-mono text-gray-600">
                      <span>A</span>
                      <span>— 26 letters —</span>
                      <span>Z</span>
                    </div>

                    {/* Chi-shift Heatmap */}
                    {result.all_shift_chis && result.all_shift_chis.length === 26 && (
                      <div>
                        <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                          <TrendingDown size={10} className="text-cyber-green" /> Chi² per Shift Heatmap
                          <span className="ml-auto text-gray-700 normal-case tracking-normal">Taller bar = more English-like at that shift</span>
                        </div>
                        <ChiHeatmap chis={result.all_shift_chis} bestShift={result.caesar_shift} />
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-[10px] font-mono border-t border-white/5 pt-3">
                      <div className="text-gray-600">
                        Chi² = <span className="text-yellow-400">{result.caesar_chi_score}</span> @ shift{' '}
                        <span className="text-cyber-blue font-bold">{result.caesar_shift}</span>
                      </div>
                      <div className="ml-auto flex items-center gap-1 text-gray-600">
                        <Info size={10} />
                        <span>Yellow = English reference</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bigram Table */}
                {result.top_bigrams && result.top_bigrams.length > 0 && (
                  <div>
                    <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <div className="w-1 h-1 rounded-full bg-cyber-purple" />
                      Repeated Bigram Analysis
                      {result.top_bigrams.length >= 3 && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-cyber-purple/10 border border-cyber-purple/20 text-cyber-purple text-[8px]">Playfair / Vigenère signal</span>
                      )}
                    </div>
                    <div className="glass-card p-4">
                      <BigramTable bigrams={result.top_bigrams} />
                    </div>
                  </div>
                )}

                {/* Phase 3 — Cipher detection */}
                <div>
                  <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-red-400" />
                    Phase 3 — Cipher Detection
                    <span className="ml-auto text-gray-700 normal-case tracking-normal flex items-center gap-1 cursor-pointer hover:text-gray-500 transition-colors"
                      onClick={() => setShowAllReasoning(v => !v)}>
                      <BarChart2 size={10} />
                      {showAllReasoning ? 'Collapse' : 'Expand all reasoning'}
                    </span>
                  </div>
                  <div className="glass-card p-4 space-y-1.5">
                    {sortedScores.map(([cipher, score]) => (
                      <CipherScoreRow
                        key={cipher}
                        cipher={cipher}
                        score={score}
                        isTop={cipher === result.top_cipher}
                        reasoning={result.all_reasonings?.[cipher] ?? result.reasoning ?? []}
                      />
                    ))}
                  </div>
                  <p className="text-[9px] font-mono text-gray-700 mt-2 flex items-center gap-1">
                    <ChevronDown size={9} /> Click any row to expand detection reasoning
                  </p>
                </div>

                {/* Phase 4 — Attack recommendation */}
                <div>
                  <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-yellow-400" />
                    Phase 4 — Attack Recommendation
                  </div>
                  <div
                    className="glass-card p-4 grid grid-cols-2 sm:grid-cols-4 gap-4"
                    style={{ borderColor: `${topMeta?.color ?? '#666'}25` }}
                  >
                    <div className="col-span-2 sm:col-span-4">
                      <div className="text-[9px] font-mono text-gray-600 uppercase mb-1">Detected Cipher</div>
                      <div className="flex items-center gap-2">
                        <span style={{ color: topMeta?.color }}>{topMeta?.icon}</span>
                        <span className="text-white font-bold text-sm">{topMeta?.label}</span>
                        <span
                          className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border"
                          style={{ color: topMeta?.color, borderColor: `${topMeta?.color}40`, background: `${topMeta?.color}10` }}
                        >
                          {result.top_confidence}% confidence
                        </span>
                      </div>
                    </div>
                    {[
                      { label: 'Attack', value: result.attack_recommendation.name },
                      { label: 'Method', value: result.attack_recommendation.method },
                      { label: 'Success Rate', value: result.attack_recommendation.success_rate },
                      { label: 'Complexity', value: result.attack_recommendation.complexity },
                    ].map(item => (
                      <div key={item.label}>
                        <div className="text-[9px] font-mono text-gray-600 uppercase mb-0.5">{item.label}</div>
                        <div className="text-xs font-mono text-white font-bold leading-snug">
                          {item.value === result.attack_recommendation.success_rate ? (
                            <span style={{ color: SUCCESS_COLORS[item.value] || '#fff' }}>{item.value}</span>
                          ) : item.value}
                        </div>
                      </div>
                    ))}
                    {!result.attack_recommendation.auto_executable && (
                      <div className="col-span-2 sm:col-span-4">
                        <Link to={`/lab`}>
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="flex items-center gap-2 text-xs font-mono font-bold px-4 py-2 rounded-xl border transition-all"
                            style={{
                              borderColor: `${topMeta?.color ?? '#fff'}40`,
                              color: topMeta?.color,
                              background: `${topMeta?.color ?? '#fff'}08`,
                            }}
                          >
                            <ExternalLink size={12} />
                            Continue in Crypto Lab → {result.attack_recommendation.lab_tab.toUpperCase()} module
                          </motion.button>
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {/* Phase 5 — Recovery result */}
                {result.auto_attack.executed && result.auto_attack.result && (
                  <div>
                    <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <div className="w-1 h-1 rounded-full bg-cyber-green" />
                      Phase 5 — Recovered Plaintext
                    </div>

                    {/* Vigenère result */}
                    {isVigenereResult && <VigenereResultPanel autoAttack={result.auto_attack} />}

                    {/* Caesar result */}
                    {isCaesarResult && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="glass-card p-5 space-y-3"
                        style={{ borderColor: 'rgba(0,255,65,0.25)', boxShadow: '0 0 30px rgba(0,255,65,0.05)' }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <ShieldCheck size={16} className="text-cyber-green" />
                            <span className="text-cyber-green font-bold text-sm font-mono">DECRYPTION SUCCESSFUL</span>
                          </div>
                          <span className="text-[10px] font-mono text-gray-500">
                            Shift {result.auto_attack.shift} · {result.attack_recommendation.name}
                          </span>
                        </div>
                        <div className="p-4 bg-black/30 rounded-xl border border-cyber-green/15">
                          <div className="text-[9px] font-mono text-gray-600 uppercase mb-1">Plaintext</div>
                          <p className="text-white font-mono text-sm break-all leading-relaxed">
                            {result.auto_attack.result}
                          </p>
                        </div>



                        {/* Top candidates table */}
                        {result.auto_attack.all_candidates && result.auto_attack.all_candidates.length > 1 && (
                          <CaesarCandidatesTable candidates={result.auto_attack.all_candidates} />
                        )}

                        <ConfidenceBar score={result.auto_attack.confidence} label="Decryption Confidence" />
                      </motion.div>
                    )}

                    {/* Monoalphabetic result */}
                    {isMonoResult && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="glass-card p-5 space-y-3"
                        style={{ borderColor: 'rgba(0,255,65,0.25)', boxShadow: '0 0 30px rgba(0,255,65,0.05)' }}
                      >
                        <div className="flex items-center gap-2">
                          <ShieldCheck size={16} className="text-cyber-green" />
                          <span className="text-cyber-green font-bold text-sm font-mono">MONO FREQUENCY MAP APPLIED</span>
                        </div>
                        <div className="p-4 bg-black/30 rounded-xl border border-cyber-green/15">
                          <div className="text-[9px] font-mono text-gray-600 uppercase mb-1">First-Pass Plaintext</div>
                          <p className="text-white font-mono text-sm break-all leading-relaxed">
                            {result.auto_attack.result}
                          </p>
                        </div>

                        <ConfidenceBar score={result.auto_attack.confidence} label="Frequency Map Confidence" />
                      </motion.div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Terminal log */}
          <AttackLog entries={logs} title="investigation.log" maxHeight="220px" />
        </div>

        {/* ── Right column: Analyst panels ── */}
        <div className="flex flex-col gap-4">
          {/* Live status */}
          <div className="glass-card p-4 space-y-2">
            <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest">Session Status</div>
            <div className="flex items-center gap-2">
              <motion.div
                className="w-2 h-2 rounded-full"
                style={{ background: isAnalyzing ? '#facc15' : result ? '#00ff41' : '#6b7280' }}
                animate={{ opacity: isAnalyzing ? [1, 0.3, 1] : 1 }}
                transition={{ duration: 0.6, repeat: isAnalyzing ? Infinity : 0 }}
              />
              <span className="text-xs font-mono text-gray-300">
                {isAnalyzing ? 'Analyzing...' : result ? 'Investigation Complete' : 'Awaiting Input'}
              </span>
            </div>
            {result && (
              <div className="pt-2 border-t border-white/5 space-y-1.5">
                {[
                  { label: 'Top Cipher', value: topMeta?.label ?? '—', color: topMeta?.color },
                  { label: 'Confidence', value: `${result.top_confidence}%`, color: result.top_confidence >= 70 ? '#00ff41' : '#facc15' },
                  { label: 'Auto-Attack', value: result.auto_attack.executed ? `✓ ${result.auto_attack.method?.replace(/_/g,' ')}` : 'Manual Required', color: result.auto_attack.executed ? '#00ff41' : '#facc15' },
                  { label: 'IoC', value: result.metrics.ic.toString(), color: result.metrics.ic > 0.055 ? '#00ff41' : result.metrics.ic > 0.042 ? '#facc15' : '#ef4444' },
                  { label: 'Key Estimate', value: result.metrics.friedman_key_estimate <= 1 ? 'Monoalpha' : `~${result.metrics.friedman_key_estimate}`, color: '#a3a3a3' },
                ].map(s => (
                  <div key={s.label} className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-gray-600">{s.label}</span>
                    <span className="font-bold" style={{ color: s.color ?? '#fff' }}>{s.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI analyst — shows profile for detected cipher */}
          <AICyberAnalyst moduleId={result?.top_cipher ?? 'caesar'} />

          {/* Reasoning Trace Panel */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="glass-card p-4 space-y-3"
              >
                <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest flex items-center gap-2">
                  <Activity size={12} className="text-cyber-blue" /> Reasoning Trace
                </div>
                <div className="space-y-2 text-[10px] font-mono">
                  {[
                    {
                      label: `Entropy (${result.metrics.entropy})`,
                      verdict: result.metrics.entropy < 4.2 ? 'pass' : 'warn',
                      note: result.metrics.entropy < 4.2 ? 'Structured — low entropy suggests substitution pattern' : 'Randomized — high entropy, poly or long key',
                    },
                    {
                      label: `IoC (${result.metrics.ic})`,
                      verdict: result.metrics.ic > 0.060 ? 'pass' : result.metrics.ic > 0.050 ? 'warn' : 'fail',
                      note: result.metrics.ic > 0.060 ? 'Near English — monoalpha / transposition' : result.metrics.ic > 0.050 ? 'Mid-range — Playfair or short Vigenère' : 'Polyalphabetic — Vigenère / OTP',
                    },
                    {
                      label: `Chi² (${result.caesar_chi_score}) @ shift ${result.caesar_shift}`,
                      verdict: result.caesar_chi_score < 50 ? 'pass' : result.caesar_chi_score < 120 ? 'warn' : 'fail',
                      note: result.caesar_chi_score < 50 ? 'Strong shift winner — Caesar likely' : result.caesar_chi_score < 120 ? 'Moderate signal' : 'Weak — no dominant shift',
                    },
                    {
                      label: `Trigrams (${result.metrics.repeated_trigrams.length})`,
                      verdict: result.metrics.repeated_trigrams.length >= 2 ? 'pass' : 'fail',
                      note: result.metrics.repeated_trigrams.length >= 2 ? `Kasiski hit (${result.metrics.repeated_trigrams.join(', ')}) — periodic key pattern` : 'No Kasiski pattern',
                    },
                    {
                      label: `Friedman key ≈ ${result.metrics.friedman_key_estimate}`,
                      verdict: result.metrics.friedman_key_estimate <= 1.5 ? 'pass' : result.metrics.friedman_key_estimate <= 6 ? 'warn' : 'fail',
                      note: result.metrics.friedman_key_estimate <= 1.5 ? 'Monoalphabetic (key len 1)' : result.metrics.friedman_key_estimate <= 6 ? `Key length ~${result.metrics.friedman_key_estimate}` : 'Long key — OTP or stream',
                    },
                    {
                      label: `J Present: ${result.metrics.has_j ? 'YES' : 'NO'}`,
                      verdict: !result.metrics.has_j ? 'warn' : 'fail',
                      note: !result.metrics.has_j ? 'J absent — Playfair replaces J with I (indicator)' : 'J present — rules out classic Playfair',
                    },
                  ].map((row, i) => (
                    <div key={i} className="flex items-start gap-2 bg-black/30 p-2 rounded border border-white/5">
                      <span className="mt-0.5 shrink-0">
                        {row.verdict === 'pass' && <CheckCircle size={11} className="text-cyber-green" />}
                        {row.verdict === 'warn' && <MinusCircle size={11} className="text-yellow-400" />}
                        {row.verdict === 'fail' && <XCircle size={11} className="text-red-400" />}
                      </span>
                      <div className="flex-1">
                        <div className="text-gray-300 font-bold">{row.label}</div>
                        <div className="text-gray-500 text-[9px] leading-snug mt-0.5">{row.note}</div>
                      </div>
                    </div>
                  ))}
                  <div className="mt-2 p-2 bg-cyber-blue/10 border border-cyber-blue/20 rounded">
                    <div className="text-cyber-blue font-bold mb-1 flex items-center gap-2">
                      <span>CONCLUSION: {topMeta?.label}</span>
                      <span className="text-[10px] bg-cyber-blue/20 px-1.5 py-0.5 rounded text-cyber-blue">{result.top_confidence}%</span>
                    </div>
                    <ul className="list-disc pl-4 text-gray-400 leading-snug space-y-1">
                      {result.reasoning?.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showReport && result && (
          <ForensicReport
            result={result}
            onClose={() => setShowReport(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default InvestigationLab;
