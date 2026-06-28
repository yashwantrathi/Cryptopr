import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind, Lock, Unlock, Zap, Play, RefreshCw } from 'lucide-react';
import axios from 'axios';

const THEORY = `
<p>The <strong style="color:#f97316">Lorenz Attractor</strong> (1963) is a chaotic dynamical system defined by three ODEs:</p>
<br/>
<p style="font-family:monospace;font-size:0.82rem;background:rgba(249,115,22,0.08);padding:10px;border-radius:8px;line-height:1.8">
  <strong>dx/dt = σ(y − x)</strong><br/>
  <strong>dy/dt = x(ρ − z) − y</strong><br/>
  <strong>dz/dt = xy − βz</strong>
</p>
<br/>
<p>The x-trajectory is quantised into bytes (0–255) forming a keystream. Two parties sharing identical (σ, ρ, β, x₀, y₀, z₀) generate the same keystream and XOR it with the plaintext/ciphertext.</p>
`;

const DEFAULT_PARAMS = { sigma: 10, rho: 28, beta: 2.667, x0: 0.1, y0: 0.0, z0: 0.0 };

// Minimal 3D canvas renderer for Lorenz orbit
function LorenzCanvas({ orbit, color = '#f97316' }: { orbit: Array<{ x: number; y: number; z: number }>; color?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const frameRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || orbit.length === 0) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;

    // Project 3D → 2D (simple isometric)
    const project = (p: { x: number; y: number; z: number }) => ({
      px: W / 2 + (p.x * 5) - (p.y * 3),
      py: H / 2 - (p.z * 4) + (p.y * 1.5),
    });

    let tail = 0;
    const TRAIL = Math.min(orbit.length, 800);

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      // Background
      ctx.fillStyle = 'rgba(0,0,0,0.0)';
      ctx.fillRect(0, 0, W, H);

      const end = Math.min(tail + 6, orbit.length);
      for (let i = Math.max(0, end - TRAIL); i < end - 1; i++) {
        const alpha = (i - (end - TRAIL)) / TRAIL;
        const p1 = project(orbit[i]);
        const p2 = project(orbit[i + 1]);
        ctx.beginPath();
        ctx.moveTo(p1.px, p1.py);
        ctx.lineTo(p2.px, p2.py);
        ctx.strokeStyle = color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Current point
      if (end > 0) {
        const cur = project(orbit[end - 1]);
        ctx.beginPath();
        ctx.arc(cur.px, cur.py, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = color;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      tail = end < orbit.length ? end : orbit.length;
      if (tail < orbit.length) {
        animRef.current = requestAnimationFrame(draw);
      } else {
        // Loop
        setTimeout(() => {
          tail = 0;
          animRef.current = requestAnimationFrame(draw);
        }, 1500);
      }
    };

    frameRef.current = 0;
    tail = 0;
    cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [orbit, color]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={280}
      style={{ width: '100%', height: '100%', maxHeight: 280 }}
    />
  );
}

// Hex display with highlight effect
function HexDisplay({ hex, label, color }: { hex: string; label: string; color: string }) {
  const chunks = hex.match(/.{1,2}/g) || [];
  return (
    <div>
      <div className="text-[9px] font-mono uppercase tracking-widest mb-1.5" style={{ color }}>{label}</div>
      <div className="font-mono text-[10px] leading-relaxed break-all p-3 rounded-lg border"
        style={{ background: `${color}08`, borderColor: `${color}25`, color: `${color}cc` }}>
        {chunks.slice(0, 48).map((b, i) => (
          <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: i * 0.015 }} className="mr-1">{b}</motion.span>
        ))}
        {chunks.length > 48 && <span className="text-gray-600">...+{chunks.length - 48} more bytes</span>}
      </div>
    </div>
  );
}

// Parameter slider
function ParamSlider({ label, value, min, max, step, onChange, color }: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; color: string;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-[9px] font-mono uppercase tracking-widest text-gray-500">{label}</span>
        <span className="text-[10px] font-mono font-bold" style={{ color }}>{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="w-full h-1 rounded-full appearance-none cursor-pointer"
        style={{ accentColor: color }}
      />
    </div>
  );
}

const ChaosModule = () => {
  const [mode, setMode] = useState<'encrypt' | 'decrypt' | 'butterfly'>('encrypt');
  const [plaintext, setPlaintext] = useState('The butterfly effect: tiny changes cause massive chaos!');
  const [ciphertextHex, setCiphertextHex] = useState('');
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [orbit, setOrbit] = useState<Array<{ x: number; y: number; z: number }>>([]);
  const [result, setResult] = useState<any>(null);
  const [butterflyResult, setButterflyResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orbitLoaded, setOrbitLoaded] = useState(false);

  // Load initial orbit on mount
  useEffect(() => {
    axios.post('http://localhost:5000/api/chaos/orbit', params)
      .then(r => { setOrbit(r.data.orbit); setOrbitLoaded(true); })
      .catch(() => {});
  }, []);

  const setParam = (key: keyof typeof params, val: number) =>
    setParams(p => ({ ...p, [key]: val }));

  const reloadOrbit = useCallback(async () => {
    setOrbitLoaded(false);
    try {
      const r = await axios.post('http://localhost:5000/api/chaos/orbit', params);
      setOrbit(r.data.orbit);
      setOrbitLoaded(true);
    } catch { setOrbitLoaded(true); }
  }, [params]);

  const runEncrypt = async () => {
    setIsLoading(true); setError(null); setResult(null);
    try {
      const r = await axios.post('http://localhost:5000/api/chaos/encrypt', { plaintext, ...params });
      setResult(r.data);
      setCiphertextHex(r.data.ciphertext_hex);
      setOrbit(r.data.orbit);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Error');
    }
    setIsLoading(false);
  };

  const runDecrypt = async () => {
    setIsLoading(true); setError(null); setResult(null);
    try {
      const r = await axios.post('http://localhost:5000/api/chaos/decrypt', { ciphertext_hex: ciphertextHex, ...params });
      setResult(r.data);
      setOrbit(r.data.orbit);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Error');
    }
    setIsLoading(false);
  };

  const runButterfly = async () => {
    setIsLoading(true); setError(null); setButterflyResult(null);
    try {
      const r = await axios.post('http://localhost:5000/api/chaos/sensitivity', { plaintext, ...params });
      setButterflyResult(r.data);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Error');
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <Wind className="text-orange-500" size={30} />
            Chaos Theory Cipher
          </h2>
          <p className="text-gray-400 text-sm">Lorenz Attractor stream cipher — deterministic chaos as a cryptographic keystream.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-orange-500/10 text-orange-400 border border-orange-500/30">Research</span>
          <span className="badge-pill bg-red-500/10 text-red-500 border border-red-500/30">Advanced</span>
        </div>
      </div>

      {/* Theory panel */}
      <div className="glass-card p-4 border border-orange-500/15">
        <div className="text-[9px] font-mono text-orange-400 uppercase tracking-widest mb-2">Theory</div>
        <div className="text-xs text-gray-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: THEORY }} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Controls */}
        <div className="glass-card p-5 flex flex-col gap-4">
          {/* Mode selector */}
          <div>
            <label className="block text-[9px] font-mono uppercase tracking-widest text-orange-400 mb-2">Mode</label>
            <div className="grid grid-cols-3 gap-1">
              {(['encrypt', 'decrypt', 'butterfly'] as const).map(m => (
                <button key={m} onClick={() => setMode(m)}
                  className="py-1.5 rounded-lg font-mono text-[9px] font-bold border transition-all uppercase tracking-wider"
                  style={{
                    background: mode === m ? 'rgba(249,115,22,0.15)' : 'transparent',
                    borderColor: mode === m ? '#f97316' : 'rgba(255,255,255,0.08)',
                    color: mode === m ? '#f97316' : '#666',
                  }}>
                  {m === 'butterfly' ? '🦋 Effect' : m}
                </button>
              ))}
            </div>
          </div>

          {/* Lorenz Parameters */}
          <div className="space-y-3">
            <div className="text-[9px] font-mono uppercase tracking-widest text-orange-400">Lorenz Parameters (Secret Key)</div>
            <ParamSlider label="σ (sigma)" value={params.sigma} min={5} max={20} step={0.5} onChange={v => setParam('sigma', v)} color="#f97316" />
            <ParamSlider label="ρ (rho)" value={params.rho} min={15} max={50} step={0.5} onChange={v => setParam('rho', v)} color="#fb923c" />
            <ParamSlider label="β (beta)" value={params.beta} min={1} max={5} step={0.001} onChange={v => setParam('beta', parseFloat(v.toFixed(3)))} color="#fdba74" />
            <ParamSlider label="x₀ (initial x)" value={params.x0} min={-5} max={5} step={0.01} onChange={v => setParam('x0', v)} color="#fed7aa" />
            <button onClick={reloadOrbit}
              className="w-full py-1.5 rounded-lg border border-white/10 text-gray-500 hover:text-orange-400 hover:border-orange-500/30 text-[10px] font-mono transition-all flex items-center justify-center gap-1.5">
              <RefreshCw size={10} /> Regenerate Orbit
            </button>
          </div>

          {/* Input */}
          {mode !== 'decrypt' ? (
            <div>
              <label className="block text-[9px] font-mono uppercase tracking-widest text-orange-400 mb-1.5">Plaintext</label>
              <textarea value={plaintext} onChange={e => setPlaintext(e.target.value)} rows={3}
                className="w-full cyber-input font-mono text-xs resize-none"
                placeholder="Enter message to encrypt..." />
            </div>
          ) : (
            <div>
              <label className="block text-[9px] font-mono uppercase tracking-widest text-orange-400 mb-1.5">Ciphertext Hex</label>
              <textarea value={ciphertextHex} onChange={e => setCiphertextHex(e.target.value)} rows={3}
                className="w-full cyber-input font-mono text-[10px] resize-none break-all"
                placeholder="Paste hex ciphertext..." />
            </div>
          )}

          <button onClick={mode === 'encrypt' ? runEncrypt : mode === 'decrypt' ? runDecrypt : runButterfly}
            disabled={isLoading}
            className="cyber-btn-primary py-2.5 w-full"
            style={{ background: 'linear-gradient(135deg, #f97316, #c2410c)' }}>
            <Play size={14} />
            {isLoading ? 'Processing...' : mode === 'encrypt' ? 'Encrypt with Chaos' : mode === 'decrypt' ? 'Decrypt' : 'Show Butterfly Effect'}
          </button>

          {error && (
            <div className="p-2.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-xs font-mono">{error}</div>
          )}
        </div>

        {/* Center: Lorenz Attractor */}
        <div className="glass-card p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-bold text-white">Lorenz Attractor (Live)</div>
            <div className="flex items-center gap-1.5 text-[9px] font-mono text-orange-400">
              <motion.div className="w-1.5 h-1.5 rounded-full bg-orange-500"
                animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }} />
              CHAOTIC
            </div>
          </div>
          <div className="flex-1 relative rounded-xl overflow-hidden"
            style={{ background: 'radial-gradient(ellipse at center, #0d0d0d 0%, #000 100%)', minHeight: 280 }}>
            {orbit.length > 0 ? (
              <LorenzCanvas orbit={orbit} color="#f97316" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-gray-600 font-mono text-xs">
                Loading attractor...
              </div>
            )}
            {/* Axes labels */}
            <div className="absolute bottom-2 left-2 text-[8px] font-mono text-orange-500/50">
              σ={params.sigma} ρ={params.rho} β={params.beta}
            </div>
          </div>

          {/* Keystream peek */}
          {result?.keystream_sample && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="mt-3 p-2.5 rounded-lg border border-orange-500/20 bg-orange-500/5">
              <div className="text-[8px] font-mono text-orange-400 uppercase tracking-widest mb-1">Keystream Sample (first 20 bytes)</div>
              <div className="flex flex-wrap gap-1">
                {result.keystream_sample.map((b: number, i: number) => (
                  <span key={i} className="text-[9px] font-mono px-1 py-0.5 rounded"
                    style={{ background: `rgba(249,115,22,${0.1 + (b / 255) * 0.3})`, color: '#fdba74' }}>
                    {b.toString(16).padStart(2, '0')}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* Right: Results */}
        <div className="flex flex-col gap-4">
          <AnimatePresence mode="wait">
            {mode !== 'butterfly' && result && (
              <motion.div key="crypto-result" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                className="glass-card p-4 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  {mode === 'encrypt'
                    ? <Lock size={14} className="text-orange-400" />
                    : <Unlock size={14} className="text-green-400" />}
                  <span className="text-xs font-bold text-white">{mode === 'encrypt' ? 'Encrypted Output' : 'Decrypted Output'}</span>
                </div>

                {mode === 'encrypt' && result.ciphertext_hex && (
                  <HexDisplay hex={result.ciphertext_hex} label="Ciphertext (Hex)" color="#f97316" />
                )}
                {mode === 'decrypt' && result.plaintext && (
                  <div>
                    <div className="text-[9px] font-mono text-green-400 uppercase tracking-widest mb-1">Recovered Plaintext</div>
                    <div className="p-3 rounded-lg border border-green-500/25 bg-green-500/5 text-green-300 font-mono text-sm">
                      {result.plaintext}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'σ', val: result.params?.sigma },
                    { label: 'ρ', val: result.params?.rho },
                    { label: 'β', val: result.params?.beta },
                    { label: 'x₀', val: result.params?.x0 },
                  ].map(({ label, val }) => (
                    <div key={label} className="p-2 rounded-lg bg-white/3 border border-white/5">
                      <div className="text-[8px] text-gray-600 font-mono">{label}</div>
                      <div className="text-orange-400 font-mono font-bold text-xs">{val}</div>
                    </div>
                  ))}
                </div>

                {mode === 'encrypt' && (
                  <button onClick={() => { setMode('decrypt'); }}
                    className="py-2 rounded-lg border border-orange-500/30 text-orange-400 text-xs font-mono hover:bg-orange-500/10 transition-all">
                    → Try Decrypt
                  </button>
                )}
              </motion.div>
            )}

            {mode === 'butterfly' && butterflyResult && (
              <motion.div key="butterfly-result" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                className="glass-card p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <Zap size={14} className="text-yellow-400" />
                  <span className="text-xs font-bold text-white">Butterfly Effect Result</span>
                </div>

                {/* Stats */}
                <div className="p-3 rounded-xl border border-yellow-500/25 bg-yellow-500/5 text-center">
                  <div className="text-3xl font-bold font-mono text-yellow-400">{butterflyResult.diff_pct}%</div>
                  <div className="text-[9px] font-mono text-gray-500 mt-1">bytes differ from Δx₀ = 10⁻¹⁰</div>
                </div>

                <div className="text-[10px] text-gray-400 font-mono leading-relaxed">
                  A change of <span className="text-yellow-400 font-bold">0.0000000001</span> in the initial x₀ parameter changed{' '}
                  <span className="text-yellow-400 font-bold">{butterflyResult.diff_bytes}/{butterflyResult.plaintext_length}</span> ciphertext bytes — demonstrating that chaos systems are cryptographically sensitive to initial conditions.
                </div>

                <HexDisplay hex={butterflyResult.original?.ciphertext_hex || ''} label={`Original x₀ = ${butterflyResult.original?.x0}`} color="#f97316" />
                <HexDisplay hex={butterflyResult.perturbed?.ciphertext_hex || ''} label={`Perturbed x₀ = ${butterflyResult.perturbed?.x0}`} color="#facc15" />
              </motion.div>
            )}

            {!result && !butterflyResult && (
              <motion.div key="idle" className="glass-card p-6 flex flex-col items-center justify-center gap-4 min-h-[300px]">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                  className="w-16 h-16 rounded-full border-2 border-dashed border-orange-500/30 flex items-center justify-center">
                  <Wind size={24} className="text-orange-500/50" />
                </motion.div>
                <div className="text-center">
                  <div className="text-sm font-bold text-gray-500 mb-1">Awaiting chaos...</div>
                  <div className="text-[10px] text-gray-600 font-mono">Configure parameters and encrypt a message</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default ChaosModule;
