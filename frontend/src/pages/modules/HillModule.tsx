import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Play, ShieldCheck, CheckCircle, AlertTriangle, Sparkles } from 'lucide-react';
import axios from 'axios';
import TheoryPanel from '../../components/ui/TheoryPanel';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import { useAchievement } from '../../components/ui/AchievementToast';

const THEORY = `
<p>The <strong style="color:#3b82f6">Hill Cipher</strong> (1929) encrypts text using linear algebra. A plaintext vector is multiplied by a secret key matrix modulo 26.</p>
<br/>
<p style="font-family:monospace;font-size:0.85rem;background:rgba(59,130,246,0.08);padding:8px;border-radius:8px"><strong>C = K × P (mod 26)</strong></p>
<br/>
<p>For a 2×2 cipher, pairs of letters are encrypted together. The key matrix K must be invertible modulo 26 (gcd(det(K), 26) = 1).</p>
`;

const ATTACK = `
<p><strong style="color:#ef4444">Known Plaintext Attack</strong>: If an attacker observes n² plaintext-ciphertext letter pairs, they can form two matrices P and C, then solve:</p>
<br/>
<p style="font-family:monospace;font-size:0.85rem;background:rgba(239,68,68,0.08);padding:8px;border-radius:8px"><strong>K = C × P⁻¹ (mod 26)</strong></p>
<br/>
<p>This requires computing the modular inverse of P. The attack fully breaks Hill if sufficient known plaintext is available, regardless of key size.</p>
`;

const DEFENSE = `
<p>Hill cipher is vulnerable to known-plaintext attacks. Modern defenses:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">Larger matrices</strong>: 10×10 Hill is harder to attack but still not secure</li>
  <li><strong style="color:#00f0ff">Nonlinear operations</strong>: AES combines linear transformations with nonlinear S-boxes to resist algebraic attacks</li>
  <li><strong style="color:#00f0ff">Authentication</strong>: Pair encryption with message authentication to prevent chosen-plaintext attacks</li>
</ul>
`;

type MatrixData = number[][];

const HillModule = () => {
  const [plaintext, setPlaintext] = useState('');
  const [ciphertext, setCiphertext] = useState('');
  const [n, setN] = useState(2);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [animStep, setAnimStep] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const { unlock, Toast } = useAchievement();

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message, type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  // Demo examples per matrix size
  const DEMO_EXAMPLES: Record<number, { plaintext: string; ciphertext: string; key: number[][] }> = {
    2: {
      plaintext: 'HELP',
      ciphertext: 'HIAT',
      key: [[3, 3], [2, 5]]
    },
    3: {
      plaintext: 'PAYMORENOW',
      ciphertext: 'LNSHDLVOOWHH',
      key: [[17, 17, 5], [21, 18, 21], [2, 2, 19]]
    }
  };

  const loadExample = useCallback(async () => {
    const demo = DEMO_EXAMPLES[n];
    // Use backend to generate the correct ciphertext for the demo key
    try {
      const res = await axios.post('http://localhost:5000/api/modules/hill/encrypt', {
        text: demo.plaintext,
        key_matrix: demo.key
      });
      setPlaintext(demo.plaintext);
      setCiphertext(res.data.ciphertext);
      addLog(`Loaded demo example for ${n}×${n} Hill cipher`, 'system');
      addLog(`Plaintext:  ${demo.plaintext}`, 'info');
      addLog(`Ciphertext: ${res.data.ciphertext}`, 'info');
      addLog(`(Key used: ${JSON.stringify(demo.key)} — try to recover it!)`, 'warning');
    } catch {
      // Fallback: use hardcoded values
      setPlaintext(demo.plaintext);
      setCiphertext(demo.ciphertext);
    }
  }, [n, addLog]);

  const attack = async () => {
    if (!plaintext || !ciphertext) return;
    setIsLoading(true);
    setError(null);
    setData(null);
    setAnimStep(0);
    setLogs([]);

    addLog(`Starting Hill KPA — matrix size: ${n}×${n}`, 'system');
    addLog(`Known plaintext: "${plaintext.toUpperCase()}"`, 'info');
    addLog(`Known ciphertext: "${ciphertext.toUpperCase()}"`, 'info');
    addLog('Building plaintext matrix P...', 'info');

    await new Promise(r => setTimeout(r, 400));
    addLog('Building ciphertext matrix C...', 'info');
    await new Promise(r => setTimeout(r, 400));

    try {
      const response = await axios.post('http://localhost:5000/api/modules/hill/attack', { plaintext, ciphertext, n });
      if (response.data.error) {
        setError(response.data.error);
        addLog(`ERROR: ${response.data.error}`, 'error');
      } else {
        setData(response.data);
        addLog('Computing P⁻¹ (mod 26) via modular matrix inversion...', 'warning');
        await new Promise(r => setTimeout(r, 600));
        addLog('Modular inverse computed successfully.', 'info');

        // Animate steps
        for (let i = 1; i <= 3; i++) {
          await new Promise(r => setTimeout(r, 500));
          setAnimStep(i);
          if (i === 1) addLog('STEP 1: Displaying input matrices P and C.', 'info');
          if (i === 2) addLog('STEP 2: Computing K = C × P⁻¹ (mod 26)...', 'warning');
          if (i === 3) {
            addLog(`STEP 3: KEY RECOVERED! K = ${JSON.stringify(response.data.key_matrix)}`, 'success');
            unlock('Matrix Master', 'Recovered a Hill Cipher key matrix!');
          }
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Server error';
      setError(msg);
      addLog(`ERROR: ${msg}`, 'error');
    }
    setIsLoading(false);
  };

  const renderMatrix = (matrix: MatrixData, title: string, color = '#00f0ff', highlightAll = false) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center"
    >
      <div className="text-xs font-mono text-gray-400 font-bold mb-2">{title}</div>
      <div className="flex items-center gap-1">
        <div className="flex flex-col h-full justify-between py-1">
          <div className="h-2 border-t border-l border-gray-500 w-2 rounded-tl" />
          <div className="h-2 border-b border-l border-gray-500 w-2 rounded-bl" />
        </div>
        <div className="inline-grid gap-1.5" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
          {matrix.flat().map((val, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.04 }}
              className="matrix-cell text-sm"
              style={{
                borderColor: highlightAll ? `${color}60` : 'rgba(255,255,255,0.08)',
                background: highlightAll ? `${color}12` : 'rgba(255,255,255,0.03)',
                color: highlightAll ? color : '#9ca3af',
                boxShadow: highlightAll ? `0 0 8px ${color}30` : 'none'
              }}
            >
              {val}
            </motion.div>
          ))}
        </div>
        <div className="flex flex-col h-full justify-between py-1">
          <div className="h-2 border-t border-r border-gray-500 w-2 rounded-tr" />
          <div className="h-2 border-b border-r border-gray-500 w-2 rounded-br" />
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Toast />
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <Cpu className="text-blue-500" size={30} />
            Hill Matrix Attack
          </h2>
          <p className="text-gray-400 text-sm">Known Plaintext Attack — recover the key matrix via modular linear algebra.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-red-500/10 text-red-500 border border-red-500/30">Hard</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 04</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#3b82f6" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Controls */}
        <div className="glass-card p-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-mono font-bold text-blue-400 uppercase tracking-widest mb-2">Matrix Size</label>
            <div className="flex gap-2">
              {[2, 3].map(val => (
                <button key={val} onClick={() => setN(val)}
                  className={`flex-1 py-2 rounded-xl font-bold font-mono text-sm border transition-all ${
                    n === val ? 'bg-blue-600 border-blue-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'border-white/10 text-gray-400 hover:text-white hover:border-white/30'
                  }`}>
                  {val}×{val}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono font-bold text-blue-400 uppercase tracking-widest mb-2">
              Known Plaintext ({n * n}+ letters)
            </label>
            <input
              type="text"
              value={plaintext}
              onChange={e => setPlaintext(e.target.value.toUpperCase())}
              className="cyber-input"
              placeholder={n === 2 ? 'e.g. HELP' : 'e.g. PAYMORENOW'}
            />
          </div>
          <div>
            <label className="block text-xs font-mono font-bold text-blue-400 uppercase tracking-widest mb-2">
              Corresponding Ciphertext ({n * n}+ letters)
            </label>
            <input
              type="text"
              value={ciphertext}
              onChange={e => setCiphertext(e.target.value.toUpperCase())}
              className="cyber-input"
              placeholder="Encrypted counterpart..."
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadExample}
              className="flex-1 py-2 rounded-xl font-bold font-mono text-xs border border-white/10 text-gray-400 hover:text-white hover:border-white/30 transition-all flex items-center justify-center gap-1.5"
            >
              <Sparkles size={13} /> Load Example
            </button>
            <button
              onClick={attack}
              disabled={isLoading || !plaintext || !ciphertext}
              className="flex-[2] cyber-btn-primary py-2.5"
              style={{ background: 'linear-gradient(135deg, #3b82f6, #1e40af)' }}
            >
              <Play size={16} />
              {isLoading ? 'Computing...' : 'Recover Key Matrix'}
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs font-mono">
              {error}
            </div>
          )}
        </div>

        {/* Matrix Visualization */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="glass-card p-5 min-h-[350px] flex flex-col">
            <h3 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-5">
              Matrix Operation Visualization
            </h3>

            {!data && !error && (
              <div className="flex-1 flex items-center justify-center text-gray-600 font-mono text-sm">
                Enter {n * n}+ characters of known plaintext/ciphertext to begin
              </div>
            )}

            {data && (
              <div className="flex-1 flex flex-col items-center gap-6">
                {/* Step 1: Input matrices */}
                <AnimatePresence>
                  {animStep >= 1 && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-6 flex-wrap justify-center">
                      {renderMatrix(data.P_matrix, 'Plaintext (P)', '#00f0ff')}
                      <div className="text-2xl text-gray-600 font-mono mt-4">×</div>
                      {renderMatrix(data.C_matrix, 'Ciphertext (C)', '#bc13fe')}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Equation */}
                {animStep >= 2 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="px-5 py-2 bg-white/3 border border-white/10 rounded-full font-mono text-sm text-gray-300">
                    K = C × P⁻¹ (mod 26)
                  </motion.div>
                )}

                {/* Step 2: Inverse */}
                <AnimatePresence>
                  {animStep >= 2 && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-6 flex-wrap justify-center">
                      {renderMatrix(data.P_inv_matrix, 'P⁻¹ (mod 26)', '#facc15')}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Step 3: Key matrix result */}
                <AnimatePresence>
                  {animStep >= 3 && (
                    <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="flex flex-col items-center gap-3">
                      <motion.div className="text-xs font-mono text-cyber-green uppercase tracking-widest animate-pulse">
                        ★ KEY RECOVERED
                      </motion.div>

                      {/* Verification badge */}
                      {data.verified !== undefined && (
                        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                          data.verified
                            ? 'bg-green-500/10 border-green-500/40 text-green-400'
                            : 'bg-yellow-500/10 border-yellow-500/40 text-yellow-400'
                        }`}>
                          {data.verified
                            ? <><CheckCircle size={12} /> VERIFIED — re-encryption matches</>  
                            : <><AlertTriangle size={12} /> MISMATCH — key may be incorrect</>}
                        </div>
                      )}

                      <div className="relative">
                        <div className="absolute -inset-4 bg-cyber-green/10 rounded-2xl blur-xl" />
                        <div className="relative">{renderMatrix(data.key_matrix, 'Recovered Key Matrix (K)', '#00ff41', true)}</div>
                      </div>

                      {data.ai_reasoning && (
                        <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg w-full max-w-sm">
                          <div className="text-[9px] font-mono text-blue-400 uppercase mb-1 flex items-center gap-1">
                            <ShieldCheck size={12} /> AI Evaluation Reasoning
                          </div>
                          <div className="text-xs font-sans text-blue-100/80 leading-relaxed text-left">
                            "{data.ai_reasoning}"
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          <AttackLog entries={logs} title="hill-kpa.log" maxHeight="180px" />
        </div>
      </div>
    </div>
  );
};

export default HillModule;
