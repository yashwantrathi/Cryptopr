import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, Lock, Unlock, Eye, EyeOff, Shuffle, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';

const THEORY_HTML = `
<p><strong style="color:#a855f7">Shamir's Secret Sharing</strong> (1979) splits a secret S into n shares such that any k shares reconstruct S, but k-1 shares reveal <em>absolutely nothing</em>.</p>
<br/>
<p style="font-family:monospace;font-size:0.82rem;background:rgba(168,85,247,0.08);padding:10px;border-radius:8px;line-height:1.8">
  <strong>f(x) = S + a₁x + a₂x² + … + a_(k-1)x^(k-1) (mod p)</strong><br/>
  Share i = (i, f(i)) — Reconstruct via Lagrange interpolation
</p>
<br/>
<p>This is the mathematical foundation of blockchain multi-sig wallets, nuclear launch codes, and distributed key management in cloud HSMs.</p>
`;

// Visual pixel grid showing a share or original
function PixelGrid({ pixels, label, color, glowing = false }: {
  pixels: number[]; label: string; color: string; glowing?: boolean;
}) {
  const cols = 8;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="text-[8px] font-mono uppercase tracking-widest" style={{ color }}>{label}</div>
      <div className="inline-grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {pixels.slice(0, 32).map((px, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.02 }}
            style={{
              width: 14, height: 14,
              background: glowing
                ? `rgb(${Math.min(255, px + 50)}, ${Math.floor(px * 0.4)}, ${Math.floor(px * 0.8)})`
                : `rgba(${px}, ${px}, ${px}, 1)`,
              borderRadius: 2,
              boxShadow: glowing ? `0 0 4px ${color}80` : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
}

// Share card
function ShareCard({
  share, selected, onToggle, color
}: {
  share: { id: number; hex: string };
  selected: boolean;
  onToggle: () => void;
  color: string;
}) {
  return (
    <motion.button
      onClick={onToggle}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="p-3 rounded-xl border-2 text-left transition-all w-full"
      style={{
        borderColor: selected ? color : 'rgba(255,255,255,0.08)',
        background: selected ? `${color}10` : 'rgba(255,255,255,0.02)',
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center font-bold font-mono text-xs"
            style={{ background: selected ? `${color}20` : 'rgba(255,255,255,0.05)', color: selected ? color : '#555' }}>
            {share.id}
          </div>
          <span className="text-[9px] font-mono text-gray-500 uppercase">Share {share.id}</span>
        </div>
        {selected
          ? <CheckCircle size={12} style={{ color }} />
          : <div className="w-3 h-3 rounded-full border border-gray-600" />}
      </div>
      <div className="font-mono text-[8px] break-all leading-relaxed"
        style={{ color: selected ? `${color}bb` : '#333' }}>
        {share.hex.substring(0, 32)}...
      </div>
    </motion.button>
  );
}

const SHARE_COLORS = ['#a855f7', '#818cf8', '#38bdf8', '#34d399', '#fb923c'];

const SecretSharingModule = () => {
  const [tab, setTab] = useState<'split' | 'reconstruct' | 'demo'>('split');
  const [secret, setSecret] = useState('My nuclear launch code: ALPHA-7-TANGO');
  const [k, setK] = useState(3);
  const [n, setN] = useState(5);
  const [splitResult, setSplitResult] = useState<any>(null);
  const [selectedShareIds, setSelectedShareIds] = useState<Set<number>>(new Set());
  const [reconstructResult, setReconstructResult] = useState<any>(null);
  const [demoResult, setDemoResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState(false);

  const doSplit = async () => {
    setIsLoading(true); setError(null); setSplitResult(null);
    setSelectedShareIds(new Set()); setReconstructResult(null);
    try {
      const r = await axios.post('http://localhost:5000/api/secret-sharing/split', { secret, k, n });
      setSplitResult(r.data);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Error');
    }
    setIsLoading(false);
  };

  const doReconstruct = async () => {
    if (!splitResult || selectedShareIds.size === 0) return;
    setIsLoading(true); setError(null); setReconstructResult(null);
    const selectedShares = splitResult.shares.filter((s: any) => selectedShareIds.has(s.id));
    try {
      const r = await axios.post('http://localhost:5000/api/secret-sharing/reconstruct', {
        shares: selectedShares,
        secret_length: splitResult.secret_length,
      });
      setReconstructResult(r.data);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Error');
    }
    setIsLoading(false);
  };

  const doDemo = async () => {
    setIsLoading(true); setError(null); setDemoResult(null);
    try {
      const r = await axios.post('http://localhost:5000/api/secret-sharing/demo', { secret, k, n });
      setDemoResult(r.data);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Error');
    }
    setIsLoading(false);
  };

  const toggleShare = useCallback((id: number) => {
    setSelectedShareIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    setReconstructResult(null);
  }, []);

  const sufficientSelected = selectedShareIds.size >= k;

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <Share2 className="text-purple-500" size={30} />
            Shamir's Secret Sharing
          </h2>
          <p className="text-gray-400 text-sm">Visual Cryptography — split a secret so no single party can reconstruct it alone.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-purple-500/10 text-purple-400 border border-purple-500/30">Research</span>
          <span className="badge-pill bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">Module 11</span>
        </div>
      </div>

      {/* Theory */}
      <div className="glass-card p-4 border border-purple-500/15">
        <div className="text-[9px] font-mono text-purple-400 uppercase tracking-widest mb-2">Theory</div>
        <div className="text-xs text-gray-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: THEORY_HTML }} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 glass-card rounded-xl w-fit">
        {(['split', 'reconstruct', 'demo'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-2 rounded-lg font-mono text-xs font-bold uppercase tracking-wider transition-all"
            style={{
              background: tab === t ? 'rgba(168,85,247,0.2)' : 'transparent',
              color: tab === t ? '#a855f7' : '#555',
              border: tab === t ? '1px solid rgba(168,85,247,0.3)' : '1px solid transparent',
            }}>
            {t === 'split' ? '✂ Split Secret' : t === 'reconstruct' ? '🔗 Reconstruct' : '🔬 K-1 Demo'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Controls */}
        <div className="glass-card p-5 flex flex-col gap-4">
          <div>
            <label className="block text-[9px] font-mono uppercase tracking-widest text-purple-400 mb-1.5">Secret</label>
            <div className="relative">
              <textarea
                value={secret}
                onChange={e => setSecret(e.target.value)}
                rows={3}
                className="w-full cyber-input font-mono text-xs resize-none pr-8"
                placeholder="Enter your secret..."
                style={{ filter: showSecret ? 'none' : 'blur(3px)' }}
              />
              <button onClick={() => setShowSecret(s => !s)}
                className="absolute right-2 top-2 text-gray-500 hover:text-purple-400 transition-colors">
                {showSecret ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
            </div>
          </div>

          {/* k / n sliders */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[9px] font-mono uppercase tracking-widest text-purple-400">Threshold k (min shares needed)</span>
                <span className="text-xs font-mono font-bold text-purple-400">{k}</span>
              </div>
              <input type="range" min={2} max={Math.min(n, 7)} step={1} value={k}
                onChange={e => { const v = parseInt(e.target.value); setK(v); if (v > n) setN(v); }}
                className="w-full h-1 rounded-full appearance-none cursor-pointer"
                style={{ accentColor: '#a855f7' }} />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[9px] font-mono uppercase tracking-widest text-purple-400">Total shares n</span>
                <span className="text-xs font-mono font-bold text-purple-400">{n}</span>
              </div>
              <input type="range" min={k} max={8} step={1} value={n}
                onChange={e => setN(parseInt(e.target.value))}
                className="w-full h-1 rounded-full appearance-none cursor-pointer"
                style={{ accentColor: '#818cf8' }} />
            </div>
          </div>

          {/* Schema diagram */}
          <div className="p-3 rounded-xl bg-purple-500/5 border border-purple-500/20">
            <div className="text-[8px] font-mono text-purple-400 uppercase tracking-widest mb-2">Schema: ({k}, {n}) Scheme</div>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: n }, (_, i) => (
                <div key={i} className="w-7 h-7 rounded-lg flex items-center justify-center text-[9px] font-mono font-bold border"
                  style={{
                    background: i < k ? 'rgba(168,85,247,0.2)' : 'rgba(255,255,255,0.03)',
                    borderColor: i < k ? '#a855f7' : 'rgba(255,255,255,0.08)',
                    color: i < k ? '#a855f7' : '#444',
                  }}>
                  {i + 1}
                </div>
              ))}
            </div>
            <div className="text-[8px] font-mono text-gray-600 mt-2">
              Purple = required shares to reconstruct
            </div>
          </div>

          <button
            onClick={tab === 'split' ? doSplit : tab === 'reconstruct' ? doReconstruct : doDemo}
            disabled={isLoading || (tab === 'reconstruct' && !splitResult)}
            className="cyber-btn-primary py-2.5 w-full"
            style={{ background: 'linear-gradient(135deg, #a855f7, #6d28d9)' }}>
            {tab === 'split' ? <><Share2 size={13} /> Split Secret</> :
             tab === 'reconstruct' ? <><Unlock size={13} /> Reconstruct</> :
             <><Shuffle size={13} /> Run Demo</>}
          </button>

          {error && (
            <div className="p-2.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-xs font-mono">{error}</div>
          )}
        </div>

        {/* Middle: Shares */}
        <div className="glass-card p-4 overflow-y-auto" style={{ maxHeight: 580 }}>
          <div className="text-xs font-bold text-white mb-3 flex items-center justify-between">
            <span>Generated Shares</span>
            {splitResult && tab === 'reconstruct' && (
              <span className="text-[9px] font-mono text-gray-500">
                {selectedShareIds.size}/{k} selected
              </span>
            )}
          </div>

          {!splitResult && (
            <div className="flex items-center justify-center h-40 text-gray-600 font-mono text-xs">
              Split a secret to generate shares
            </div>
          )}

          {splitResult && (
            <div className="space-y-2">
              {splitResult.shares.map((share: any, i: number) => (
                <ShareCard
                  key={share.id}
                  share={share}
                  selected={selectedShareIds.has(share.id)}
                  onToggle={() => tab === 'reconstruct' && toggleShare(share.id)}
                  color={SHARE_COLORS[i % SHARE_COLORS.length]}
                />
              ))}
            </div>
          )}

          {tab === 'reconstruct' && splitResult && (
            <div className="mt-3 p-2.5 rounded-lg border text-[9px] font-mono text-center"
              style={{
                borderColor: sufficientSelected ? 'rgba(52,211,153,0.3)' : 'rgba(251,146,60,0.3)',
                color: sufficientSelected ? '#34d399' : '#fb923c',
                background: sufficientSelected ? 'rgba(52,211,153,0.05)' : 'rgba(251,146,60,0.05)',
              }}>
              {sufficientSelected
                ? `✓ ${selectedShareIds.size} shares selected — ready to reconstruct!`
                : `Need ${k - selectedShareIds.size} more share(s) (threshold = ${k})`}
            </div>
          )}
        </div>

        {/* Right: Visual & Results */}
        <div className="flex flex-col gap-4">
          {/* Pixel visualization */}
          {splitResult && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4">
              <div className="text-xs font-bold text-white mb-3">Pixel Visualization</div>
              <div className="flex flex-wrap gap-4 justify-center">
                <PixelGrid
                  pixels={splitResult.visual_original}
                  label="Original Secret"
                  color="#a855f7"
                  glowing={true}
                />
                {splitResult.visual_shares.map((vs: any, i: number) => (
                  <PixelGrid
                    key={vs.id}
                    pixels={vs.pixels}
                    label={`Share ${vs.id}`}
                    color={SHARE_COLORS[i % SHARE_COLORS.length]}
                  />
                ))}
              </div>
              <div className="mt-3 text-[9px] font-mono text-gray-600 text-center">
                Each share looks like random noise — information-theoretically secure
              </div>
            </motion.div>
          )}

          {/* Reconstruction result */}
          <AnimatePresence>
            {tab === 'reconstruct' && reconstructResult && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="glass-card p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle size={14} className="text-green-400" />
                  <span className="text-xs font-bold text-white">Reconstruction Result</span>
                </div>
                <div className="p-3 rounded-xl border border-green-500/25 bg-green-500/5">
                  <div className="text-[8px] font-mono text-green-400 uppercase tracking-widest mb-1">Recovered Secret</div>
                  <div className="text-green-300 font-mono text-sm break-all">{reconstructResult.secret}</div>
                </div>
                <div className="text-[10px] font-mono text-gray-500">
                  Used {reconstructResult.shares_used} of {n} shares via Lagrange interpolation
                </div>
              </motion.div>
            )}

            {tab === 'demo' && demoResult && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="glass-card p-4 space-y-3">
                <div className="text-xs font-bold text-white mb-1">K-1 Security Demo</div>

                {/* Insufficient result */}
                <div className="p-3 rounded-xl border border-red-500/25 bg-red-500/5">
                  <div className="flex items-center gap-1 text-[8px] font-mono text-red-400 uppercase tracking-widest mb-1">
                    <XCircle size={10} /> With {demoResult.k - 1} shares (insufficient)
                  </div>
                  <div className="text-red-300 font-mono text-sm break-all">
                    {demoResult.result_insufficient}
                  </div>
                </div>

                {/* Correct result */}
                <div className="p-3 rounded-xl border border-green-500/25 bg-green-500/5">
                  <div className="flex items-center gap-1 text-[8px] font-mono text-green-400 uppercase tracking-widest mb-1">
                    <CheckCircle size={10} /> With {demoResult.k} shares (sufficient)
                  </div>
                  <div className="text-green-300 font-mono text-sm break-all">
                    {demoResult.result_correct}
                  </div>
                </div>

                <div className="text-[10px] font-mono text-gray-500 leading-relaxed">
                  The k-1 result is <span className="text-red-400 font-bold">mathematically meaningless</span> — Shamir's scheme is information-theoretically secure. Even with unlimited computing power, k-1 shares cannot reveal the secret.
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!splitResult && !demoResult && (
            <div className="glass-card p-6 flex flex-col items-center justify-center gap-4 min-h-[200px]">
              <div className="flex gap-2">
                {Array.from({ length: 5 }, (_, i) => (
                  <motion.div key={i}
                    animate={{ y: [-4, 4, -4], opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 2, delay: i * 0.3, repeat: Infinity }}
                    className="w-8 h-8 rounded-lg border-2 flex items-center justify-center text-xs font-mono font-bold"
                    style={{ borderColor: SHARE_COLORS[i] + '60', color: SHARE_COLORS[i] + '80' }}>
                    {i + 1}
                  </motion.div>
                ))}
              </div>
              <div className="text-sm font-bold text-gray-500 text-center">Split a secret to begin</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SecretSharingModule;
