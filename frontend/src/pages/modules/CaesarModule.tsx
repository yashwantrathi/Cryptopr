import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, CheckCircle2, Zap, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import TheoryPanel from '../../components/ui/TheoryPanel';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import ConfidenceBar from '../../components/ui/ConfidenceBar';
import { useAchievement } from '../../components/ui/AchievementToast';

const THEORY = `
<p>The <strong style="color:#00f0ff">Caesar Cipher</strong> is a substitution cipher attributed to Julius Caesar (~58 BC). Each letter in the plaintext is shifted by a fixed number of positions in the alphabet.</p>
<br/>
<p>For a shift of <code style="background:rgba(0,240,255,0.1);padding:2px 6px;border-radius:4px">k</code>: <code style="background:rgba(0,240,255,0.1);padding:2px 6px;border-radius:4px">E(x) = (x + k) mod 26</code></p>
<br/>
<p>The total keyspace is only <strong style="color:#facc15">26 possible keys</strong>, making it trivially breakable by exhaustive search (brute force) or frequency analysis.</p>
`;

const ATTACK = `
<p><strong style="color:#ef4444">Brute Force Attack</strong>: With only 26 possible shifts, an attacker simply tries every key and scores each decryption using an English letter frequency model.</p>
<br/>
<p>Each candidate plaintext is scored by comparing its letter distribution to known English frequencies (e.g., E=12.7%, T=9.1%, A=8.2%). The candidate with the highest score is the most likely plaintext.</p>
<br/>
<p>Time complexity: <code style="background:rgba(239,68,68,0.1);padding:2px 6px;border-radius:4px">O(26 × n)</code> — linear in ciphertext length.</p>
`;

const DEFENSE = `
<p>The Caesar cipher has <strong style="color:#00ff41">no viable defense</strong> — it is fundamentally broken. Modern alternatives include:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem;space-y:4px">
  <li><strong style="color:#00f0ff">AES-256</strong>: 2²⁵⁶ possible keys — computationally infeasible to brute force</li>
  <li><strong style="color:#00f0ff">Vigenère with long key</strong>: Multiple shift values that repeat (still vulnerable to IC analysis)</li>
  <li><strong style="color:#00f0ff">One-Time Pad</strong>: Theoretically unbreakable but impractical at scale</li>
</ul>
`;

const CaesarModule = () => {
  const [ciphertext, setCiphertext] = useState('');
  const [isAttacking, setIsAttacking] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [progress, setProgress] = useState(0);
  const [currentKey, setCurrentKey] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const { unlock, Toast } = useAchievement();

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message,
      type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  const startAttack = async () => {
    if (!ciphertext) return;
    setIsAttacking(true);
    setResults([]);
    setProgress(0);
    setLogs([]);
    setCurrentKey(null);

    addLog('Initializing brute force engine...', 'system');
    addLog(`Target ciphertext: "${ciphertext.slice(0, 40)}${ciphertext.length > 40 ? '...' : ''}"`, 'info');
    addLog('Keyspace: 26 possible shifts (Caesar Cipher)', 'info');

    // Simulate key testing with delays
    const testDelay = 60; // ms per key shown
    for (let k = 0; k < 26; k++) {
      await new Promise(r => setTimeout(r, testDelay));
      setCurrentKey(k);
      setProgress(((k + 1) / 26) * 100);
    }

    addLog('All 26 keys tested. Scoring by English frequency...', 'warning');

    try {
      const response = await axios.post('http://localhost:5000/api/modules/caesar/brute-force', { ciphertext });
      const top = response.data.results;
      setResults(top);
      setCurrentKey(null);

      addLog(`Best candidate: Shift=${top[0]?.shift} → Score=${top[0]?.score?.toFixed(2)}`, 'success');
      addLog(`Probable plaintext: "${top[0]?.plaintext?.slice(0, 50)}"`, 'success');
      addLog('Attack completed. Encryption broken.', 'success');
      unlock('First Crack!', 'Successfully brute-forced a Caesar cipher.');
    } catch (error) {
      addLog('Error communicating with analysis server.', 'error');
    }

    setIsAttacking(false);
    setProgress(100);
  };

  const replay = async () => {
    if (results.length === 0 || isAttacking) return;
    setIsAttacking(true);
    setProgress(0);
    setLogs([]);
    addLog('--- REPLAY MODE ENGAGED ---', 'system');
    
    const testDelay = 30;
    for (let k = 0; k < 26; k++) {
      await new Promise(r => setTimeout(r, testDelay));
      setCurrentKey(k);
      setProgress(((k + 1) / 26) * 100);
    }
    
    addLog('Replay complete.', 'success');
    setCurrentKey(null);
    setIsAttacking(false);
  };

  const reset = () => {
    setCiphertext('');
    setResults([]);
    setProgress(0);
    setIsAttacking(false);
    setCurrentKey(null);
    setLogs([]);
  };

  const topScore = results[0]?.score ?? 0;
  const maxPossibleScore = 200;
  const confidence = Math.min(100, (topScore / maxPossibleScore) * 100);

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Toast />

      {/* Module Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <ShieldAlert className="text-cyber-blue neon-text-blue" size={30} />
            Caesar Brute Force
          </h2>
          <p className="text-gray-400 text-sm">Exhaustive key search across all 26 shifts of a shift cipher.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/30">Easy</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 01</span>
          <span className="badge-pill bg-white/5 text-gray-400 border border-white/10">Keyspace: 26</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#00f0ff" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Controls */}
        <div className="flex flex-col gap-4">
          <div className="glass-card p-5">
            <label className="block text-xs font-mono font-bold text-cyber-blue uppercase tracking-widest mb-2">
              Target Ciphertext
            </label>
            <textarea
              value={ciphertext}
              onChange={(e) => setCiphertext(e.target.value)}
              disabled={isAttacking}
              className="cyber-input h-28 resize-none"
              placeholder="KHOOR ZRUOG (Hello World, shift 3)..."
            />
              <div className="flex gap-2">
                <button
                  onClick={startAttack}
                  disabled={!ciphertext.trim() || isAttacking}
                  className="cyber-btn-primary flex-1 py-2 text-sm"
                >
                  {isAttacking ? 'Brute-Forcing...' : 'Start Brute Force'}
                </button>
                {results.length > 0 && (
                  <button onClick={replay} disabled={isAttacking} className="cyber-btn-ghost px-4 py-2 text-cyber-blue">
                    Replay
                  </button>
                )}
                <button onClick={reset} disabled={isAttacking} className="cyber-btn-ghost px-4 py-2">
                  Reset
                </button>
              </div>
          </div>

          {/* Stats */}
          <div className="glass-card p-5 space-y-3">
            <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-1">Attack Stats</div>
            <div className="space-y-2">
              {[
                { label: 'Keyspace', value: '26', color: 'text-white' },
                { label: 'Complexity', value: 'O(26n)', color: 'text-cyber-green' },
                { label: 'Status', value: isAttacking ? 'RUNNING' : results.length > 0 ? 'CRACKED' : 'IDLE', color: isAttacking ? 'text-yellow-400' : results.length > 0 ? 'text-cyber-green' : 'text-gray-500' },
                { label: 'Keys Tested', value: isAttacking ? `${currentKey ?? 0}/26` : results.length > 0 ? '26/26' : '0/26', color: 'text-gray-300' },
              ].map(s => (
                <div key={s.label} className="flex justify-between font-mono text-xs">
                  <span className="text-gray-500">{s.label}</span>
                  <span className={`font-bold ${s.color} ${s.value === 'RUNNING' ? 'animate-pulse' : ''}`}>{s.value}</span>
                </div>
              ))}
            </div>

            {/* Progress */}
            <div className="mt-2">
              <div className="flex justify-between text-xs font-mono text-gray-500 mb-1">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-cyber-blue to-cyber-purple"
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.15 }}
                />
              </div>
            </div>

            {/* Animated scanning key */}
            <AnimatePresence>
              {isAttacking && currentKey !== null && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="mt-2 p-3 bg-cyber-blue/5 border border-cyber-blue/20 rounded-lg font-mono text-xs text-center">
                  <div className="text-gray-500 mb-0.5">Trying shift</div>
                  <div className="text-cyber-blue text-2xl font-bold">{currentKey}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Confidence */}
          {results.length > 0 && (
            <ConfidenceBar score={confidence} label="Decryption Confidence" />
          )}
        </div>

        {/* Results */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="glass-card p-5 flex-1 flex flex-col">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-3">
              <Zap size={16} className="text-yellow-400" />
              Analysis Results
              {results.length > 0 && (
                <span className="ml-auto text-xs font-mono text-cyber-green animate-pulse">
                  ● {results.length} CANDIDATES FOUND
                </span>
              )}
            </h3>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {results.length === 0 && !isAttacking && (
                <div className="h-48 flex flex-col items-center justify-center text-gray-600">
                  <ShieldAlert size={40} className="mb-3 opacity-30" />
                  <p className="font-mono text-sm">Enter ciphertext and launch attack</p>
                </div>
              )}
              {isAttacking && (
                <div className="h-48 flex flex-col items-center justify-center gap-4">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    className="w-12 h-12 border-2 border-cyber-blue border-t-transparent rounded-full"
                  />
                  <p className="text-cyber-blue font-mono text-sm animate-pulse">Testing all keys...</p>
                </div>
              )}
              {results.map((result, idx) => {
                const isTop = idx === 0;
                const rowScore = Math.min(100, (result.score / maxPossibleScore) * 100);
                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className={`p-3 rounded-xl border font-mono text-sm flex gap-3 ${
                      isTop
                        ? 'bg-cyber-blue/10 border-cyber-blue/40 shadow-[0_0_20px_rgba(0,240,255,0.08)]'
                        : 'bg-white/2 border-white/5 hover:border-white/15 transition-colors'
                    }`}
                  >
                    {/* Key badge */}
                    <div className={`flex flex-col items-center justify-center w-12 h-12 rounded-lg border shrink-0 ${
                      isTop ? 'bg-cyber-blue/20 border-cyber-blue/50 text-cyber-blue' : 'bg-white/5 border-white/10 text-gray-400'
                    }`}>
                      <span className="text-[10px]">Key</span>
                      <span className="text-lg font-bold">{result.shift}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${isTop ? 'text-cyber-blue' : 'text-gray-600'}`}>
                          {isTop ? '★ PROBABLE PLAINTEXT' : 'CANDIDATE'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-gray-500">Score: {result.score?.toFixed(1)}</span>
                          {isTop && <CheckCircle2 size={12} className="text-cyber-green" />}
                        </div>
                      </div>
                      <p className={`truncate text-sm ${isTop ? 'text-white' : 'text-gray-400'}`}>
                        {result.plaintext}
                      </p>
                      {/* Mini score bar */}
                      <div className="h-0.5 bg-white/5 rounded mt-1.5">
                        <div
                          className={`h-full rounded ${isTop ? 'bg-cyber-blue' : 'bg-white/20'}`}
                          style={{ width: `${rowScore}%` }}
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Best decryption highlighted */}
            {results.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 space-y-3"
              >
                <div className="p-4 rounded-xl border border-cyber-green/30 bg-cyber-green/5 animate-cracked">
                  <div className="text-[10px] font-mono text-cyber-green uppercase tracking-widest mb-1">Best Decryption (Shift {results[0]?.shift})</div>
                  <p className="text-white font-mono text-sm break-all">{results[0]?.plaintext}</p>
                </div>

                {results[0]?.ai_reasoning && (
                  <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                    <div className="text-[9px] font-mono text-blue-400 uppercase mb-1 flex items-center gap-1">
                      <ShieldCheck size={12} /> AI Evaluation Reasoning
                    </div>
                    <div className="text-xs font-sans text-blue-100/80 leading-relaxed">
                      "{results[0].ai_reasoning}"
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </div>

          <AttackLog entries={logs} title="brute-force.log" maxHeight="200px" />
        </div>
      </div>
    </div>
  );
};

export default CaesarModule;
