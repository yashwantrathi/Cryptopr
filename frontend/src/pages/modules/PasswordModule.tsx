import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, ShieldAlert, ShieldX, Eye, EyeOff,
  Zap, AlertTriangle, CheckCircle2, Clock, Key, Info
} from 'lucide-react';
import axios from 'axios';

// ── Types ─────────────────────────────────────────────────────────────────────
interface CrackTime { seconds: number; human: string; speed_bps: number; }
interface AnalysisResult {
  password_length: number;
  character_pool: number;
  pool_entropy_bits: number;
  shannon_entropy_bits: number;
  combinations: number;
  composition: { lowercase: number; uppercase: number; digits: number; symbols: number };
  patterns_found: string[];
  crack_times: Record<string, CrackTime>;
  score: number;
  grade: string;
  color: string;
  score_breakdown: { entropy_score: number; shannon_bonus: number; length_bonus: number; penalty: number };
  suggestions: string[];
  entropy_breakdown: Array<{ label: string; bits: number; desc: string }>;
}

// ── Strength gauge arc ────────────────────────────────────────────────────────
function StrengthGauge({ score, color, grade }: { score: number; color: string; grade: string }) {
  const R = 70;
  const cx = 90, cy = 90;
  const circumference = Math.PI * R; // half circle
  const progress = (score / 100) * circumference;

  const getArcColor = (s: number) => {
    if (s < 20) return '#ef4444';
    if (s < 40) return '#f97316';
    if (s < 60) return '#facc15';
    if (s < 80) return '#84cc16';
    return '#00ff41';
  };
  const arcColor = getArcColor(score);

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={180} height={110} viewBox="0 0 180 110">
        {/* Background arc */}
        <path
          d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
          fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={14} strokeLinecap="round"
        />
        {/* Colored progress arc */}
        <motion.path
          d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
          fill="none"
          stroke={arcColor}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 8px ${arcColor}80)` }}
        />
        {/* Tick marks */}
        {[0, 25, 50, 75, 100].map(pct => {
          const angle = Math.PI - (pct / 100) * Math.PI;
          const x = cx + (R + 12) * Math.cos(angle);
          const y = cy - (R + 12) * Math.sin(angle);
          return (
            <text key={pct} x={x} y={y} textAnchor="middle" dominantBaseline="middle"
              fontSize={7} fill="rgba(255,255,255,0.2)" fontFamily="monospace">
              {pct}
            </text>
          );
        })}
        {/* Score number */}
        <text x={cx} y={cy - 8} textAnchor="middle" fontSize={28} fontWeight="900"
          fill={arcColor} fontFamily="monospace" style={{ filter: `drop-shadow(0 0 6px ${arcColor})` }}>
          {score}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fontSize={10} fill={arcColor}
          fontFamily="monospace" fontWeight="bold">
          / 100
        </text>
      </svg>
      <motion.div
        key={grade}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-sm font-black font-mono uppercase tracking-widest px-4 py-1.5 rounded-full border"
        style={{ color, borderColor: `${color}40`, background: `${color}10` }}>
        {grade}
      </motion.div>
    </div>
  );
}

// ── Crack time bar ────────────────────────────────────────────────────────────
function CrackTimeBar({ algo, data }: { algo: string; data: CrackTime }) {
  const secs = data.seconds;
  // Map log scale: 0s → 0%, 1 year → 70%, universe → 100%
  const UNIVERSE = 4.32e17;
  const logPct = secs <= 0 ? 0 : Math.min(100, (Math.log10(secs + 1) / Math.log10(UNIVERSE + 1)) * 100);

  const barColor = secs < 60 ? '#ef4444'
    : secs < 86400 ? '#f97316'
    : secs < 31536000 ? '#facc15'
    : secs < 1e10 ? '#84cc16'
    : '#00ff41';

  const ALGO_COLORS: Record<string, string> = {
    MD5: '#ef4444', SHA1: '#f97316', SHA256: '#facc15', bcrypt: '#00ff41'
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded"
            style={{ color: ALGO_COLORS[algo], background: `${ALGO_COLORS[algo]}15`, border: `1px solid ${ALGO_COLORS[algo]}30` }}>
            {algo}
          </span>
          <span className="text-[10px] font-mono" style={{ color: barColor }}>{data.human}</span>
        </div>
        <span className="text-[8px] font-mono text-gray-600">
          {(data.speed_bps / 1e9).toFixed(0)}G/s
        </span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <motion.div className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${barColor}80, ${barColor})` }}
          initial={{ width: 0 }}
          animate={{ width: `${logPct}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

// ── Entropy meter ─────────────────────────────────────────────────────────────
function EntropyMeter({ bits, max = 128, label, color }: { bits: number; max?: number; label: string; color: string }) {
  const pct = Math.min(100, (bits / max) * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[9px] font-mono">
        <span className="text-gray-500">{label}</span>
        <span className="font-bold" style={{ color }}>{bits} bits</span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <motion.div className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${color}60, ${color})` }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
      <div className="text-[8px] font-mono text-gray-600 flex justify-between">
        <span>0</span>
        <span className="text-gray-700">Secure ≥ 72 bits</span>
        <span>{max}+</span>
      </div>
    </div>
  );
}

// ── Character composition bar ─────────────────────────────────────────────────
function CompositionBar({ composition, total }: { composition: Record<string, number>; total: number }) {
  const CATS = [
    { key: 'lowercase', label: 'a-z', color: '#00f0ff' },
    { key: 'uppercase', label: 'A-Z', color: '#bc13fe' },
    { key: 'digits',    label: '0-9', color: '#facc15' },
    { key: 'symbols',   label: '!@#', color: '#f97316' },
  ];
  return (
    <div className="space-y-2">
      <div className="flex h-3 rounded-full overflow-hidden gap-px">
        {CATS.map(cat => {
          const pct = total > 0 ? (composition[cat.key] / total) * 100 : 0;
          return pct > 0 ? (
            <motion.div key={cat.key} initial={{ width: 0 }}
              animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }}
              style={{ background: cat.color, minWidth: 4 }} />
          ) : null;
        })}
        {total === 0 && <div className="w-full bg-white/5" />}
      </div>
      <div className="flex gap-3 flex-wrap">
        {CATS.map(cat => (
          <div key={cat.key} className="flex items-center gap-1 text-[9px] font-mono">
            <div className="w-2 h-2 rounded-sm" style={{ background: cat.color }} />
            <span className="text-gray-500">{cat.label}</span>
            <span className="font-bold" style={{ color: composition[cat.key] > 0 ? cat.color : '#374151' }}>
              {composition[cat.key]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Example passwords ─────────────────────────────────────────────────────────
const EXAMPLES = [
  { label: 'Very Weak', pw: 'password123', color: '#ef4444' },
  { label: 'Weak',      pw: 'Monkey2024!', color: '#f97316' },
  { label: 'Fair',      pw: 'Tr0ub4dor&3', color: '#facc15' },
  { label: 'Strong',    pw: 'k#9Lm!vQ2p@X', color: '#84cc16' },
  { label: 'Very Strong', pw: 'c0rr3ct-H0rse-B@tt3ry-St4ple!', color: '#00ff41' },
];

// ── Main component ────────────────────────────────────────────────────────────
const PasswordModule = () => {
  const [password, setPassword] = useState('');
  const [contextStr, setContextStr] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced auto-analyze on every keystroke
  const analyze = useCallback(async (pw: string, ctx: string) => {
    if (!pw) { setResult(null); return; }
    setIsLoading(true);
    try {
      const r = await axios.post('http://localhost:5000/api/password/analyze', { password: pw, context: ctx });
      setResult(r.data);
    } catch { /* silent */ }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => analyze(password, contextStr), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [password, contextStr, analyze]);

  const topCrack = result ? Object.entries(result.crack_times).sort((a, b) => b[1].seconds - a[1].seconds)[0] : null;

  return (
    <div className="space-y-4 max-w-6xl mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <ShieldCheck className="text-green-400" size={30} />
            Password Strength Analyzer
          </h2>
          <p className="text-gray-400 text-sm">
            Shannon entropy · combinatorial analysis · real-world crack time estimation
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-green-500/10 text-green-400 border border-green-500/30">Information Theory</span>
          <span className="badge-pill bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">Module 12</span>
        </div>
      </div>

      {/* Theory Banner */}
      <div className="glass-card p-4 border border-green-500/15">
        <div className="text-[9px] font-mono text-green-400 uppercase tracking-widest mb-2">Mathematical Foundation</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[10px] font-mono">
          {[
            { label: 'Shannon Entropy', formula: 'H = -Σ p(x) log₂ p(x)', desc: 'Measures information density', color: '#00f0ff' },
            { label: 'Pool Entropy',    formula: 'E = log₂(pool^length)', desc: 'Theoretical max key space', color: '#bc13fe' },
            { label: 'Crack Time',      formula: 'T = pool^len / speed',   desc: 'Real-world brute-force estimate', color: '#facc15' },
          ].map(item => (
            <div key={item.label} className="p-2.5 rounded-lg border"
              style={{ borderColor: `${item.color}20`, background: `${item.color}06` }}>
              <div className="font-bold mb-0.5" style={{ color: item.color }}>{item.label}</div>
              <div className="font-mono text-[9px] text-gray-400 bg-black/30 rounded px-1.5 py-0.5 mb-1">{item.formula}</div>
              <div className="text-gray-600 text-[9px]">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* LEFT: Input */}
        <div className="flex flex-col gap-4">

          {/* Password input */}
          <div className="glass-card p-5 space-y-4">
            <div className="text-[9px] font-mono text-green-400 uppercase tracking-widest">Enter Password</div>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="cyber-input w-full pr-10 text-base tracking-widest"
                placeholder="Type any password..."
                autoComplete="new-password"
                spellCheck={false}
              />
              <button onClick={() => setShowPw(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-green-400 transition-colors">
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            <div className="text-[9px] font-mono text-cyan-400 uppercase tracking-widest pt-2">Personal Context (Optional)</div>
            <input
              type="text"
              value={contextStr}
              onChange={e => setContextStr(e.target.value)}
              className="cyber-input w-full text-xs"
              placeholder="e.g. Yashwanth, 26, 2002 (comma separated)"
              spellCheck={false}
            />

            {/* Live strength bar */}
            {password && (
              <div className="space-y-1">
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div className="h-full rounded-full"
                    animate={{ width: `${result?.score ?? 0}%` }}
                    transition={{ duration: 0.3 }}
                    style={{
                      background: result
                        ? `linear-gradient(90deg, ${result.color}60, ${result.color})`
                        : 'rgba(255,255,255,0.1)'
                    }} />
                </div>
                <div className="flex justify-between text-[8px] font-mono text-gray-600">
                  <span>Weak</span><span>Fair</span><span>Strong</span>
                </div>
              </div>
            )}

            {/* Pool info */}
            {result && (
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                <div className="p-2 rounded-lg bg-white/3 border border-white/5">
                  <div className="text-gray-600 text-[8px] uppercase mb-0.5">Length</div>
                  <div className="font-bold text-white">{result.password_length}</div>
                </div>
                <div className="p-2 rounded-lg bg-white/3 border border-white/5">
                  <div className="text-gray-600 text-[8px] uppercase mb-0.5">Char Pool</div>
                  <div className="font-bold text-cyan-400">{result.character_pool}</div>
                </div>
                <div className="col-span-2 p-2 rounded-lg bg-white/3 border border-white/5">
                  <div className="text-gray-600 text-[8px] uppercase mb-0.5">Total Combinations</div>
                  <div className="font-bold text-purple-400 text-[9px] break-all">
                    {result.character_pool}^{result.password_length} ≈ {
                      result.combinations > 1e15
                        ? `${result.combinations.toExponential(2)}`
                        : result.combinations.toLocaleString()
                    }
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Example passwords */}
          <div className="glass-card p-4 space-y-3">
            <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">Try Examples</div>
            {EXAMPLES.map(ex => (
              <motion.button
                key={ex.pw}
                whileHover={{ x: 4 }}
                onClick={() => setPassword(ex.pw)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-all"
                style={{ borderColor: `${ex.color}25`, background: `${ex.color}06` }}>
                <div>
                  <div className="text-[9px] font-mono font-bold" style={{ color: ex.color }}>{ex.label}</div>
                  <div className="text-[10px] font-mono text-gray-500 mt-0.5 tracking-wider">
                    {showPw ? ex.pw : '•'.repeat(Math.min(ex.pw.length, 18))}
                  </div>
                </div>
                <Key size={11} style={{ color: ex.color }} />
              </motion.button>
            ))}
          </div>
        </div>

        {/* CENTER: Score gauge + entropy */}
        <div className="flex flex-col gap-4">
          <div className="glass-card p-5 flex flex-col items-center gap-4">
            <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest self-start">Security Score</div>

            {!password ? (
              <div className="flex flex-col items-center gap-3 py-8">
                <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }}
                  className="w-16 h-16 rounded-full border-2 border-dashed border-white/10 flex items-center justify-center">
                  <ShieldCheck size={28} className="text-gray-700" />
                </motion.div>
                <span className="text-xs font-mono text-gray-600">Type a password to analyze</span>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                {result && (
                  <motion.div key={result.score} initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }} className="w-full space-y-4">
                    <div className="flex justify-center">
                      <StrengthGauge score={result.score} color={result.color} grade={result.grade} />
                    </div>

                    {/* Score breakdown */}
                    <div className="space-y-1.5">
                      <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">Score Breakdown</div>
                      {[
                        { label: 'Pool entropy',    val: result.score_breakdown.entropy_score, color: '#00f0ff', max: 60, sign: '+' },
                        { label: 'Shannon bonus',   val: result.score_breakdown.shannon_bonus, color: '#bc13fe', max: 20, sign: '+' },
                        { label: 'Length bonus',    val: result.score_breakdown.length_bonus,  color: '#00ff41', max: 20, sign: '+' },
                        { label: 'Pattern penalty', val: result.score_breakdown.penalty,       color: '#ef4444', max: 40, sign: '-' },
                      ].map(item => (
                        <div key={item.label} className="flex items-center gap-2 text-[9px] font-mono">
                          <span className="w-24 text-gray-600 shrink-0">{item.label}</span>
                          <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                            <motion.div className="h-full rounded-full"
                              animate={{ width: `${(item.val / item.max) * 100}%` }}
                              transition={{ duration: 0.5 }}
                              style={{ background: item.color }} />
                          </div>
                          <span className="w-8 text-right font-bold" style={{ color: item.color }}>
                            {item.sign}{item.val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>

          {/* Entropy meters */}
          {result && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card p-5 space-y-4">
              <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">Entropy Analysis</div>
              <EntropyMeter bits={result.pool_entropy_bits} max={128} label="Pool Entropy (log₂ key space)" color="#00f0ff" />
              <EntropyMeter bits={result.shannon_entropy_bits} max={80} label="Shannon Entropy (info density)" color="#bc13fe" />

              {/* Composition */}
              <div>
                <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest mb-2">Composition</div>
                <CompositionBar composition={result.composition} total={result.password_length} />
              </div>
            </motion.div>
          )}
        </div>

        {/* RIGHT: Crack times + suggestions */}
        <div className="flex flex-col gap-4">
          {result && (
            <>
              {/* Crack time card */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                className="glass-card p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Clock size={13} className="text-red-400" />
                  <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">Crack Time Estimate</div>
                </div>
                <div className="text-[8px] font-mono text-gray-600 leading-relaxed">
                  Using modern GPU hardware (hashcat). Time for exhaustive brute-force:
                </div>

                <div className="space-y-3">
                  {Object.entries(result.crack_times).map(([algo, data]) => (
                    <CrackTimeBar key={algo} algo={algo} data={data} />
                  ))}
                </div>

                {topCrack && (
                  <div className="p-2.5 rounded-lg border border-yellow-500/20 bg-yellow-500/5">
                    <div className="text-[8px] font-mono text-yellow-400 mb-1">⚡ Best protection: bcrypt</div>
                    <div className="text-[9px] font-mono text-gray-500 leading-relaxed">
                      bcrypt's intentional slowness (100K/s vs 60B/s for MD5) adds ~19 bits of effective security.
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Patterns found */}
              {result.patterns_found.length > 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="glass-card p-4 space-y-2 border border-red-500/20">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={12} className="text-red-400" />
                    <div className="text-[9px] font-mono text-red-400 uppercase tracking-widest">
                      Weak Patterns Detected
                    </div>
                  </div>
                  {result.patterns_found.map((p, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex items-start gap-2 text-[10px] font-mono text-red-300/80 bg-red-500/5 rounded-lg px-3 py-2 border border-red-500/15">
                      <ShieldX size={10} className="text-red-400 mt-0.5 shrink-0" />
                      {p}
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {/* Suggestions */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="glass-card p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Info size={12} className="text-cyan-400" />
                  <div className="text-[9px] font-mono text-cyan-400 uppercase tracking-widest">Recommendations</div>
                </div>
                {result.suggestions.map((s, i) => (
                  <div key={i} className="flex items-start gap-2 text-[10px] font-mono text-gray-400 py-1.5 border-b border-white/3 last:border-0">
                    <CheckCircle2 size={10} className="text-cyan-400 mt-0.5 shrink-0" />
                    {s}
                  </div>
                ))}
              </motion.div>

              {/* Fun comparison */}
              {result.crack_times.MD5 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="glass-card p-4 border border-purple-500/20">
                  <div className="text-[9px] font-mono text-purple-400 uppercase tracking-widest mb-2">
                    🔐 Perspective
                  </div>
                  <div className="text-[10px] font-mono text-gray-500 leading-relaxed">
                    {result.crack_times.MD5.seconds < 1
                      ? `A GPU cracks this password instantly — before you can blink.`
                      : result.crack_times.MD5.seconds < 86400
                      ? `A GPU cluster could crack this in ${result.crack_times.MD5.human} — try adding more character types.`
                      : result.crack_times.SHA256.seconds > 1e8
                      ? `Even with a supercomputer, cracking this SHA-256 hash would take ${result.crack_times.SHA256.human}. 🏆`
                      : `This password offers moderate protection. Using bcrypt or Argon2 extends security to ${result.crack_times.bcrypt.human}.`
                    }
                  </div>
                </motion.div>
              )}
            </>
          )}

          {!result && !password && (
            <div className="glass-card p-8 flex flex-col items-center gap-4">
              <div className="flex gap-2">
                {['#ef4444', '#f97316', '#facc15', '#84cc16', '#00ff41'].map((c, i) => (
                  <motion.div key={c}
                    animate={{ height: [20, 40, 20] }}
                    transition={{ duration: 1.2, delay: i * 0.2, repeat: Infinity }}
                    className="w-3 rounded-full" style={{ background: c }} />
                ))}
              </div>
              <div className="text-xs font-mono text-gray-600 text-center">
                Real-time analysis powered by<br />Shannon Information Theory
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PasswordModule;
