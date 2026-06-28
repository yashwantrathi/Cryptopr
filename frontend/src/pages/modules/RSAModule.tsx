import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, Play, RefreshCw, Key, Clock, Zap } from 'lucide-react';
import axios from 'axios';
import TheoryPanel from '../../components/ui/TheoryPanel';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import ConfidenceBar from '../../components/ui/ConfidenceBar';
import { useAchievement } from '../../components/ui/AchievementToast';

const THEORY = `
<p><strong style="color:#ef4444">RSA</strong> (Rivest–Shamir–Adleman, 1977) is an asymmetric cryptosystem based on the practical difficulty of factoring the product of two large prime numbers.</p>
<br/>
<p>Key generation:</p>
<ol style="list-style:decimal;padding-left:1.5rem;font-family:monospace;font-size:0.82rem">
  <li>Choose two large primes: <strong>p</strong>, <strong>q</strong></li>
  <li>Compute modulus: <strong>n = p × q</strong></li>
  <li>Compute Euler's totient: <strong>φ(n) = (p-1)(q-1)</strong></li>
  <li>Choose public exponent: <strong>e</strong> (usually 65537)</li>
  <li>Compute private key: <strong>d = e⁻¹ (mod φ(n))</strong></li>
</ol>
`;

const ATTACK = `
<p><strong style="color:#ef4444">Integer Factorization Attack</strong>: If an attacker can factor n into p and q, they can compute φ(n) and recover the private key d.</p>
<br/>
<p>For small n, trial division up to √n is trivially fast. For RSA-2048 (n ≈ 2²⁰⁴⁸), the best known algorithm (GNFS) would take <strong style="color:#facc15">billions of years</strong> on current hardware.</p>
<br/>
<p>This module demonstrates why weak (small) key sizes are catastrophically insecure.</p>
`;

const DEFENSE = `
<p>Defenses against RSA factorization attacks:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">Key size ≥ 2048 bits</strong>: NIST recommended minimum (prefer 4096-bit)</li>
  <li><strong style="color:#00f0ff">Random prime generation</strong>: Use cryptographically secure RNG (CSPRNG)</li>
  <li><strong style="color:#00f0ff">Post-Quantum alternatives</strong>: CRYSTALS-Kyber, NTRU — resistant to Shor's quantum algorithm</li>
  <li><strong style="color:#00f0ff">Padding schemes</strong>: OAEP padding prevents other RSA attacks</li>
</ul>
`;

const securityTimeline = [
  { bits: 16, label: '16-bit', time: 'Microseconds', color: '#ef4444', risk: 100 },
  { bits: 32, label: '32-bit', time: 'Milliseconds', color: '#f97316', risk: 90 },
  { bits: 48, label: '48-bit', time: 'Milliseconds', color: '#fb923c', risk: 85 },
  { bits: 64, label: '64-bit', time: 'Seconds', color: '#facc15', risk: 75 },
  { bits: 512, label: '512-bit', time: 'Hours', color: '#a3e635', risk: 40 },
  { bits: 1024, label: '1024-bit', time: 'Months', color: '#4ade80', risk: 20 },
  { bits: 2048, label: '2048-bit', time: '> 1000 years', color: '#00f0ff', risk: 2 },
  { bits: 4096, label: '4096-bit', time: 'Theoretically secure', color: '#bc13fe', risk: 0 },
];

const RSAModule = () => {
  const [bits, setBits] = useState(32);
  const [keys, setKeys] = useState<any>(null);
  const [attackResult, setAttackResult] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAttacking, setIsAttacking] = useState(false);
  const [attackProgress, setAttackProgress] = useState(0);
  const [currentDivisor, setCurrentDivisor] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const { unlock, Toast } = useAchievement();
  const [manualN, setManualN] = useState('');
  const [manualE, setManualE] = useState('65537');

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message, type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  const generateKeys = async () => {
    setIsGenerating(true);
    setAttackResult(null);
    setLogs([]);
    setAttackProgress(0);

    addLog(`Generating ${bits}-bit RSA keypair...`, 'system');
    try {
      const response = await axios.post('http://localhost:5000/api/modules/rsa/generate', { bits });
      setKeys(response.data);
      addLog(`Prime p = ${response.data.p}`, 'info');
      addLog(`Prime q = ${response.data.q}`, 'info');
      addLog(`Modulus n = ${response.data.n}`, 'info');
      addLog(`Public exponent e = ${response.data.e}`, 'info');
      addLog('WARNING: This key is deliberately weak for demonstration.', 'warning');
      addLog('Key generation complete.', 'success');
    } catch (err) {
      addLog('Key generation failed.', 'error');
    }
    setIsGenerating(false);
  };

  const loadManualKey = () => {
    setAttackResult(null);
    setLogs([]);
    setAttackProgress(0);

    let inferredBits = 16;
    try {
      const nBig = BigInt(manualN);
      if (nBig > BigInt(0)) {
        const bitLen = nBig.toString(2).length;
        if (bitLen <= 24) inferredBits = 16;
        else if (bitLen <= 40) inferredBits = 32;
        else if (bitLen <= 56) inferredBits = 48;
        else if (bitLen <= 80) inferredBits = 64;
        else if (bitLen <= 768) inferredBits = 512;
        else if (bitLen <= 1536) inferredBits = 1024;
        else if (bitLen <= 3072) inferredBits = 2048;
        else inferredBits = 4096;
      }
    } catch (e) { }

    setBits(inferredBits);

    setKeys({
      n: manualN,
      e: manualE,
      p: '?',
      q: '?',
      d: '?'
    });
    addLog(`Loaded custom public key (n=${manualN}, e=${manualE})`, 'system');
  };

  const attack = async () => {
    if (!keys) return;
    setIsAttacking(true);
    setAttackResult(null);
    setAttackProgress(0);
    setCurrentDivisor(null);

    addLog('Initializing factorization attack...', 'system');
    addLog(`Target n = ${keys.n}`, 'info');
    const nNum = Number(keys.n);
    addLog(`Scanning divisors from 2 to √${keys.n} ≈ ${Math.ceil(Math.sqrt(nNum))}`, 'info');

    // Animate scanning progress (keys.n is a string — must convert to number first)
    const sqrtN = Math.ceil(Math.sqrt(nNum));
    const steps = Math.min(isFinite(sqrtN) ? sqrtN : 40, 40); // show max 40 steps for animation
    for (let i = 0; i < steps; i++) {
      const divisor = Math.round(2 + (i / steps) * (sqrtN - 2));
      setCurrentDivisor(divisor);
      setAttackProgress((i / steps) * 85);
      if (i % 5 === 0) addLog(`Testing d = ${divisor}...`, 'info');
      await new Promise(r => setTimeout(r, 60));
    }

    addLog('Factor candidate found! Verifying...', 'warning');

    try {
      const response = await axios.post('http://localhost:5000/api/modules/rsa/attack', { n: keys.n, e: keys.e });
      setAttackResult(response.data);
      setAttackProgress(100);
      setCurrentDivisor(null);

      if (response.data.success) {
        setKeys((prev: any) => ({ ...prev, p: response.data.p, q: response.data.q, d: response.data.d }));
        addLog(`CRACKED! p = ${response.data.p}`, 'success');
        addLog(`CRACKED! q = ${response.data.q}`, 'success');
        const phiN = (BigInt(response.data.p) - 1n) * (BigInt(response.data.q) - 1n);
        addLog(`φ(n) = (p-1)(q-1) = ${phiN}`, 'info');
        addLog(`Private key d = ${response.data.d}`, 'success');
        addLog(`Time taken: ${response.data.time_taken}s`, 'success');
        unlock('Code Breaker', 'Successfully factored an RSA modulus!');
      } else {
        addLog(`FAILED: ${response.data.error}`, 'error');
      }
    } catch (err) {
      addLog('Attack failed — server error.', 'error');
    }
    setIsAttacking(false);
  };

  const currentSecurity = securityTimeline.find(s => s.bits === bits)
    || securityTimeline.reduce((prev, curr) =>
      Math.abs(curr.bits - bits) < Math.abs(prev.bits - bits) ? curr : prev
    );

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Toast />
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <ShieldAlert className="text-red-500" size={30} />
            Weak RSA Exploit
          </h2>
          <p className="text-gray-400 text-sm">Integer factorization attack to recover private keys from small RSA moduli.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-red-500/10 text-red-500 border border-red-500/30">Hard</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 05</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#ef4444" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Controls */}
        <div className="flex flex-col gap-4">
          <div className="glass-card p-5">
            <label className="block text-xs font-mono font-bold text-blue-400 uppercase tracking-widest mb-3">Key Size (bits)</label>
            <div className="flex gap-2 flex-wrap mb-4">
              {[16, 32, 48, 64].map(b => (
                <button key={b} onClick={() => setBits(b)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-sm font-bold border transition-all ${bits === b ? 'bg-blue-600 border-blue-500 text-white' : 'border-white/10 text-gray-400 hover:text-white hover:border-white/30'
                    }`}>
                  {b}-bit
                </button>
              ))}
            </div>

            {/* Security warning bar */}
            <div className="p-3 rounded-xl border text-xs font-mono space-y-1.5"
              style={{ borderColor: `${currentSecurity.color}40`, background: `${currentSecurity.color}08` }}>
              <div className="flex justify-between">
                <span className="text-gray-400">Security Level</span>
                <span style={{ color: currentSecurity.color }} className="font-bold">{currentSecurity.time}</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${currentSecurity.risk}%`, background: currentSecurity.color }} />
              </div>
              <div style={{ color: currentSecurity.color }} className="text-center font-bold">
                {currentSecurity.risk > 70 ? '⚠ CRITICALLY WEAK' : currentSecurity.risk > 30 ? '⚠ WEAK' : '✓ SECURE'}
              </div>
            </div>

            <button onClick={generateKeys} disabled={isGenerating}
              className="w-full py-2.5 mt-3 flex items-center justify-center gap-2 font-bold rounded-xl transition-all disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', color: '#fff', boxShadow: '0 0 20px rgba(59,130,246,0.3)' }}>
              <RefreshCw size={16} className={isGenerating ? 'animate-spin' : ''} />
              Generate {bits}-bit Keypair
            </button>

            <div className="mt-4 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">Custom Public Key</label>
                {keys && keys.p !== '?' && (
                  <button
                    onClick={() => { setManualN(keys.n); setManualE(keys.e); }}
                    className="text-[10px] font-mono text-blue-400 hover:text-blue-300 border border-blue-400/30 hover:border-blue-400/60 px-2 py-0.5 rounded transition-all"
                  >
                    ← Use Generated
                  </button>
                )}
              </div>
              <div className="space-y-2 mb-3">
                <div>
                  <div className="text-[10px] text-gray-500 font-mono mb-1">Modulus (n)</div>
                  <input type="text" value={manualN} onChange={e => setManualN(e.target.value.replace(/[^0-9]/g, ''))} className="cyber-input w-full text-xs py-1.5" placeholder="Generate a keypair first, then click ← Use Generated" />
                </div>
                <div>
                  <div className="text-[10px] text-gray-500 font-mono mb-1">Exponent (e)</div>
                  <input type="text" value={manualE} onChange={e => setManualE(e.target.value.replace(/[^0-9]/g, ''))} className="cyber-input w-full text-xs py-1.5" />
                </div>
              </div>
              {manualN && (
                (BigInt(manualN) % BigInt(2) === BigInt(0)) ||
                (BigInt(manualN) % BigInt(3) === BigInt(0) && manualN.length > 5)
              ) ? (
                <div className="mb-2 p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-[10px] font-mono text-yellow-400">
                  ⚠ n is divisible by a small prime — may not be a valid RSA key
                </div>
              ) : null}
              <button onClick={loadManualKey} disabled={!manualN || !manualE || isAttacking || isGenerating}
                className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-bold text-gray-300 transition-all disabled:opacity-40">
                Load Custom Key
              </button>
            </div>
          </div>

          {keys && (
            <div className="glass-card p-5 space-y-3">
              <div className="text-xs font-mono text-blue-400 uppercase tracking-widest font-bold">Public Key (Visible)</div>
              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex gap-2"><span className="text-gray-500 w-20">n (modulus)</span><span className="text-white break-all">{keys.n}</span></div>
                <div className="flex gap-2"><span className="text-gray-500 w-20">e (exponent)</span><span className="text-white">{keys.e}</span></div>
              </div>
              <div className="border-t border-white/5 pt-3">
                <div className="text-xs font-mono text-red-400 uppercase tracking-widest font-bold mb-2 flex items-center gap-1.5">
                  <Key size={12} /> Private Key (Secret — hover)
                </div>
                <div className="blur-sm hover:blur-none transition-all duration-300 space-y-1 font-mono text-xs">
                  <div className="flex gap-2"><span className="text-gray-500 w-8">p</span><span className="text-red-400 break-all">{keys.p}</span></div>
                  <div className="flex gap-2"><span className="text-gray-500 w-8">q</span><span className="text-red-400 break-all">{keys.q}</span></div>
                  <div className="flex gap-2"><span className="text-gray-500 w-8">d</span><span className="text-red-400 break-all">{keys.d}</span></div>
                </div>
              </div>
              <button onClick={attack} disabled={isAttacking}
                className="cyber-btn-danger w-full py-2.5">
                <Play size={16} /> {isAttacking ? 'Factoring...' : 'Launch Attack'}
              </button>
            </div>
          )}
        </div>

        {/* Attack Visualization */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="glass-card p-5 flex-1 flex flex-col min-h-[300px]">
            <h3 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-5 flex items-center gap-2">
              <Zap size={16} className="text-yellow-400" />
              Factorization Engine
            </h3>

            {!keys && (
              <div className="flex-1 flex items-center justify-center text-gray-600 font-mono text-sm">
                Generate a keypair to begin the attack
              </div>
            )}

            {keys && !attackResult && (
              <div className="flex-1 flex flex-col justify-center gap-5">
                {/* Scanning animation */}
                {isAttacking && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <div className="text-center">
                      <div className="text-gray-400 text-xs font-mono mb-1">Scanning divisors...</div>
                      <motion.div
                        className="text-4xl font-mono font-bold text-cyber-blue"
                        animate={{ opacity: [1, 0.3, 1] }}
                        transition={{ repeat: Infinity, duration: 0.5 }}
                      >
                        {currentDivisor ?? '...'}
                      </motion.div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono text-gray-500">
                        <span>Progress</span><span>{Math.round(attackProgress)}%</span>
                      </div>
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <motion.div className="h-full rounded-full bg-gradient-to-r from-red-500 to-yellow-400"
                          animate={{ width: `${attackProgress}%` }} transition={{ duration: 0.3 }} />
                      </div>
                    </div>
                  </motion.div>
                )}

                {!isAttacking && keys && (
                  <div className="text-center text-gray-600 font-mono text-sm">
                    Attack ready. Click "Launch Attack" above.
                  </div>
                )}
              </div>
            )}

            {/* Result */}
            <AnimatePresence>
              {attackResult?.success && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/40 rounded-xl">
                    <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center text-white font-bold text-xs">✗</div>
                    <div>
                      <div className="text-red-400 font-bold text-sm">ENCRYPTION BROKEN</div>
                      <div className="text-gray-400 text-xs font-mono flex items-center gap-1.5 mt-0.5">
                        <Clock size={10} /> Cracked in {attackResult.time_taken}s
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Recovered p', value: attackResult.p, color: '#ef4444' },
                      { label: 'Recovered q', value: attackResult.q, color: '#ef4444' },
                    ].map(item => (
                      <div key={item.label} className="p-3 bg-white/3 border border-white/8 rounded-xl font-mono">
                        <div className="text-xs text-gray-500 mb-1">{item.label}</div>
                        <div className="font-bold break-all text-sm" style={{ color: item.color }}>{item.value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 bg-red-500/8 border border-red-500/30 rounded-xl">
                    <div className="text-xs text-gray-500 font-mono mb-1">Recovered Private Exponent (d)</div>
                    <div className="text-red-400 font-mono font-bold text-sm break-all">{attackResult.d}</div>
                  </div>

                  <ConfidenceBar score={98} label="Attack Success Confidence" />
                  {attackResult.complexity && (
                    <div className="text-[10px] font-mono text-gray-500 text-center mt-1">
                      {attackResult.complexity}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Security Timeline */}
          <div className="glass-card p-5">
            <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-3">RSA Security Timeline</div>
            <div className="space-y-2">
              {securityTimeline.map(s => (
                <div key={s.bits} className={`flex items-center gap-3 p-2 rounded-lg transition-all ${bits === s.bits ? 'bg-white/5 border border-white/10' : ''}`}>
                  <div className="w-16 text-xs font-mono font-bold text-right" style={{ color: s.color }}>{s.label}</div>
                  <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${s.risk}%`, background: s.color }} />
                  </div>
                  <div className="w-36 text-xs font-mono text-gray-400">{s.time}</div>
                </div>
              ))}
            </div>
          </div>

          <AttackLog entries={logs} title="rsa-factorization.log" maxHeight="180px" />
        </div>
      </div>
    </div>
  );
};

export default RSAModule;
