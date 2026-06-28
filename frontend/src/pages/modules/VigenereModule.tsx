import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Play, Lock, Unlock, RefreshCw, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import ConfidenceBar from '../../components/ui/ConfidenceBar';
import TheoryPanel from '../../components/ui/TheoryPanel';

const THEORY = `
<p>The <strong style="color:#facc15">Vigenère Cipher</strong> is a polyalphabetic substitution cipher. It uses a keyword to shift letters by varying amounts, flattening the frequency distribution and defeating simple frequency analysis.</p>
<br/>
<p>It was considered <em>le chiffre indéchiffrable</em> (the indecipherable cipher) for 300 years until Friedrich Kasiski published the first general attack in 1863.</p>
`;

const ATTACK = `
<p><strong style="color:#ef4444">Kasiski Examination & Index of Coincidence</strong></p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">Kasiski</strong>: Repeated sequences in the ciphertext often occur when the same plaintext letters are encrypted by the same key letters. The distance between these repeats is likely a multiple of the key length.</li>
  <li><strong style="color:#00f0ff">Index of Coincidence (IoC)</strong>: Polyalphabetic ciphers have an IoC closer to random (~0.038). By splitting the text into <em>k</em> columns, if <em>k</em> is the correct key length, each column is encrypted with a single Caesar shift, so the average IoC of the columns jumps to ~0.065 (English).</li>
  <li><strong style="color:#00f0ff">Column Break</strong>: Once the key length <em>k</em> is known, we break the ciphertext into <em>k</em> interleaved Caesar ciphers and solve each via frequency analysis.</li>
</ul>
`;

const DEFENSE = `
<p>Vigenère is fundamentally insecure due to its repeating key.</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">One-Time Pad (OTP)</strong>: If the key is truly random, never reused, and as long as the plaintext, the cipher becomes a One-Time Pad, which is mathematically unbreakable (perfect secrecy).</li>
  <li>Modern stream ciphers (like ChaCha20) operate on similar principles but use cryptographic pseudo-random number generators instead of a repeating keyword.</li>
</ul>
`;

const VigenereModule = () => {
  const [mode, setMode] = useState<'encrypt' | 'decrypt' | 'attack'>('attack');
  
  // Encrypt/Decrypt state
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [resultText, setResultText] = useState('');
  
  // Attack state
  const [ciphertext, setCiphertext] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [animStep, setAnimStep] = useState(0);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message, type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  const handleEncryptDecrypt = async (operation: 'encrypt' | 'decrypt') => {
    if (!text || !key) return;
    try {
      const res = await axios.post('http://localhost:5000/api/vigenere/encrypt', { text, key, mode: operation });
      setResultText(res.data.result);
    } catch (e: any) {
      console.error(e);
    }
  };

  const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

  const runAttack = async () => {
    if (!ciphertext) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setLogs([]);
    setAnimStep(0);

    addLog('Starting Vigenère Cryptanalysis...', 'system');
    addLog(`Ciphertext length: ${ciphertext.replace(/[^a-zA-Z]/g, '').length}`, 'info');

    try {
      const response = await axios.post('http://localhost:5000/api/vigenere/analyze', { ciphertext });
      const data = response.data;

      // Simulate steps for UI
      setAnimStep(1); // Show Kasiski
      addLog('Phase 1: Kasiski Examination', 'info');
      addLog(`Found ${data.kasiski.sequences.length} repeated sequences.`, 'success');
      await delay(800);

      setAnimStep(2); // Show IC
      addLog('Phase 2: Index of Coincidence (IoC)', 'info');
      addLog('Testing key lengths 2-16 to find monoalphabetic columns...', 'info');
      await delay(800);

      setAnimStep(3); // Show Key Length
      addLog(`Phase 3: Key Length Estimation`, 'warning');
      addLog(`Estimated Key Length = ${data.estimated_key_length}`, 'success');
      await delay(800);
      
      setAnimStep(4); // Multi-Candidate
      addLog(`Phase 4: Multi-Candidate Evaluation`, 'info');
      addLog(`Testing top ${data.top_candidates?.length || 1} key lengths via frequency analysis & fitness scoring...`, 'info');
      await delay(800);
      
      setAnimStep(5); // Final Result
      if (data.confidence >= 40) {
        addLog(`Phase 5: Recovery Successful`, 'success');
        addLog(`Best candidate fitness score: ${data.top_candidates?.[0]?.fitness || 0}`, 'success');
      } else {
        addLog(`Phase 5: Recovery Failed (Low Confidence)`, 'error');
        addLog(`Best candidate fitness score: ${data.top_candidates?.[0]?.fitness || 0}`, 'warning');
      }
      
      if (data.warning) {
        addLog(data.warning, 'warning');
      }

      setAnalysisResult(data);
      setIsAnalyzing(false);
    } catch (e: any) {
      addLog(e.response?.data?.error || e.message, 'error');
      setIsAnalyzing(false);
    }
  };

  const replayAttack = async () => {
    if (!analysisResult) return;
    setIsAnalyzing(true);
    setLogs([]);
    setAnimStep(0);
    
    addLog('Replaying Vigenère Cryptanalysis...', 'system');
    await delay(500);
    setAnimStep(1); addLog('Phase 1: Kasiski Examination', 'info'); await delay(800);
    setAnimStep(2); addLog('Phase 2: Index of Coincidence (IoC)', 'info'); await delay(800);
    setAnimStep(3); addLog(`Phase 3: Key Length Estimation`, 'warning'); await delay(800);
    setAnimStep(4); addLog(`Phase 4: Multi-Candidate Evaluation`, 'info'); await delay(800);
    setAnimStep(5); 
    if (analysisResult.confidence >= 40) addLog(`Phase 5: Recovery Successful`, 'success');
    else addLog(`Phase 5: Recovery Failed (Low Confidence)`, 'error');
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <Activity className="text-yellow-400" size={30} />
            Vigenère Cryptanalysis Lab
          </h2>
          <p className="text-gray-400 text-sm">Polyalphabetic cipher encryption, decryption, and Kasiski/IoC cryptanalysis.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">Medium</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 09</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#facc15" />

      {/* Mode Switcher */}
      <div className="flex gap-2">
        {['attack', 'encrypt', 'decrypt'].map(m => (
          <button
            key={m}
            onClick={() => { setMode(m as any); setAnalysisResult(null); setAnimStep(0); }}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-lg border transition-all ${
              mode === m 
                ? 'bg-yellow-400/20 text-yellow-400 border-yellow-400/50' 
                : 'bg-black/20 text-gray-400 border-white/5 hover:bg-white/5'
            }`}
          >
            {m.toUpperCase()}
          </button>
        ))}
      </div>

      {mode !== 'attack' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-card p-5 space-y-4">
            <div>
              <label className="block text-xs font-mono font-bold text-yellow-400 uppercase tracking-widest mb-2">
                Input Text
              </label>
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                className="cyber-input h-24 resize-none"
                placeholder={mode === 'encrypt' ? "Plaintext to encrypt..." : "Ciphertext to decrypt..."}
              />
            </div>
            <div>
              <label className="block text-xs font-mono font-bold text-yellow-400 uppercase tracking-widest mb-2">
                Keyword
              </label>
              <input
                type="text"
                value={key}
                onChange={e => setKey(e.target.value)}
                className="cyber-input uppercase"
                placeholder="e.g. SECRET"
              />
            </div>
            <button
              onClick={() => handleEncryptDecrypt(mode)}
              disabled={!text || !key}
              className="cyber-btn-primary w-full py-2.5"
              style={{ background: 'linear-gradient(135deg, #facc15, #ca8a04)', color: '#000' }}
            >
              {mode === 'encrypt' ? <Lock size={16} /> : <Unlock size={16} />}
              {mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}
            </button>
          </div>
          <div className="glass-card p-5">
            <label className="block text-xs font-mono font-bold text-gray-400 uppercase tracking-widest mb-2">
              Result
            </label>
            <div className="p-4 bg-black/30 rounded-xl border border-white/10 min-h-[150px] font-mono text-sm break-all text-white">
              {resultText || 'Awaiting input...'}
            </div>
          </div>
        </div>
      )}

      {mode === 'attack' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Attack Controls & Log */}
          <div className="flex flex-col gap-4">
            <div className="glass-card p-5 space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-yellow-400 uppercase tracking-widest mb-2">
                  Ciphertext
                </label>
                <textarea
                  value={ciphertext}
                  onChange={e => setCiphertext(e.target.value)}
                  disabled={isAnalyzing}
                  className="cyber-input h-32 resize-none"
                  placeholder="Paste Vigenère ciphertext here..."
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={runAttack}
                  disabled={!ciphertext || isAnalyzing}
                  className="cyber-btn-primary flex-1 py-2 text-sm"
                  style={{ background: 'linear-gradient(135deg, #facc15, #ca8a04)', color: '#000' }}
                >
                  {isAnalyzing ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
                  Analyze & Crack
                </button>
                {analysisResult && (
                  <button onClick={replayAttack} disabled={isAnalyzing} className="cyber-btn-ghost px-4 py-2 text-yellow-400">
                    Replay
                  </button>
                )}
                <button 
                  onClick={() => { setCiphertext(''); setAnalysisResult(null); setLogs([]); setAnimStep(0); }} 
                  disabled={isAnalyzing} 
                  className="cyber-btn-ghost px-4 py-2"
                >
                  Reset
                </button>
              </div>
            </div>
            <AttackLog entries={logs} title="vigenere-kasiski.log" maxHeight="300px" />
          </div>

          {/* Analysis View */}
          <div className="xl:col-span-2 flex flex-col gap-4">
            <AnimatePresence>
              {analysisResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  {/* Step 1 & 2: Kasiski & IoC */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Kasiski Table */}
                    {animStep >= 1 && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4">
                        <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                          <div className="w-1 h-1 rounded-full bg-cyan-400" /> Kasiski Examination
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          <table className="w-full text-left text-[10px] font-mono">
                            <thead className="text-gray-500 sticky top-0 bg-[#0d0d1a] border-b border-white/5">
                              <tr>
                                <th className="py-2 px-1">Sequence</th>
                                <th className="py-2 px-1">Count</th>
                                <th className="py-2 px-1">Distances</th>
                              </tr>
                            </thead>
                            <tbody>
                              {analysisResult.kasiski.sequences.map((seq: any, i: number) => (
                                <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                                  <td className="py-2 px-1 text-cyan-400 font-bold">{seq.sequence}</td>
                                  <td className="py-2 px-1 text-white">{seq.positions.length}</td>
                                  <td className="py-2 px-1 text-gray-400 truncate max-w-[120px]" title={seq.distances.join(', ')}>
                                    {seq.distances.join(', ')}
                                  </td>
                                </tr>
                              ))}
                              {analysisResult.kasiski.sequences.length === 0 && (
                                <tr><td colSpan={3} className="py-4 text-center text-gray-500">No repeated sequences found (text too short).</td></tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </motion.div>
                    )}

                    {/* IoC Estimation */}
                    {animStep >= 2 && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4">
                        <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                          <div className="w-1 h-1 rounded-full bg-purple-400" /> Index of Coincidence
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between text-[9px] font-mono text-gray-500 mb-1">
                            <span>Random (~0.038)</span>
                            <span>English (~0.065)</span>
                          </div>
                          {analysisResult.ic_estimation.ic_estimates.map((est: any, i: number) => {
                            const isTop = i === 0;
                            // map 0.035 - 0.075 to 0 - 100%
                            const percentage = Math.max(0, Math.min(100, (est.ic - 0.035) / 0.040 * 100));
                            return (
                              <div key={est.length} className="flex items-center gap-2">
                                <div className="w-12 text-[10px] font-mono text-gray-400">Len: {est.length}</div>
                                <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden relative">
                                  {/* English marker */}
                                  <div className="absolute left-[75%] top-0 bottom-0 w-px bg-white/30 z-10" />
                                  <motion.div
                                    className="h-full rounded-full"
                                    style={{ background: isTop ? '#facc15' : '#bc13fe' }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${percentage}%` }}
                                  />
                                </div>
                                <div className="w-12 text-right text-[10px] font-mono text-white">
                                  {est.ic.toFixed(3)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Step 4: Multi-Candidate Table */}
                  {animStep >= 4 && analysisResult.top_candidates && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4">
                      <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <div className="w-1 h-1 rounded-full bg-pink-400" /> Candidate Evaluation (Fitness Scoring)
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[10px] font-mono">
                          <thead className="text-gray-500 border-b border-white/5">
                            <tr>
                              <th className="py-2 px-1">Len</th>
                              <th className="py-2 px-1">Key</th>
                              <th className="py-2 px-1">Plaintext Snippet</th>
                              <th className="py-2 px-1 text-right">Fitness</th>
                            </tr>
                          </thead>
                          <tbody>
                            {analysisResult.top_candidates.map((cand: any, i: number) => (
                              <tr key={i} className={`border-b border-white/5 hover:bg-white/5 ${i === 0 ? 'bg-yellow-400/5' : ''}`}>
                                <td className={`py-2 px-1 ${i === 0 ? 'text-yellow-400 font-bold' : 'text-gray-400'}`}>{cand.length}</td>
                                <td className={`py-2 px-1 ${i === 0 ? 'text-yellow-400 font-bold' : 'text-cyan-400'}`}>{cand.key}</td>
                                <td className="py-2 px-1 text-white truncate max-w-[150px]">{cand.plaintext.substring(0, 30)}...</td>
                                <td className={`py-2 px-1 text-right ${i === 0 ? 'text-yellow-400 font-bold' : 'text-gray-400'}`}>{cand.fitness}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 5: Final Result */}
                  {animStep >= 5 && (
                    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className={`glass-card p-5 space-y-4 border ${analysisResult.confidence >= 40 ? 'border-yellow-400/20' : 'border-red-500/30'}`}>
                      <div className="flex items-center justify-between border-b border-white/5 pb-3">
                        <div className="flex items-center gap-2">
                          {analysisResult.confidence >= 40 ? (
                            <>
                              <ShieldCheck size={16} className="text-yellow-400" />
                              <span className="text-yellow-400 font-bold text-sm font-mono">RECOVERY SUCCESSFUL</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck size={16} className="text-red-500" />
                              <span className="text-red-500 font-bold text-sm font-mono">RECOVERY FAILED</span>
                            </>
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-gray-400">Friedman Est: {analysisResult.ic_estimation.friedman_estimation}</span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <div className="text-[9px] font-mono text-gray-600 uppercase mb-1">Recovered Keyword</div>
                          <div className={`p-3 ${analysisResult.confidence >= 40 ? 'bg-yellow-400/10 border-yellow-400/30 text-yellow-400' : 'bg-red-500/10 border-red-500/30 text-red-500'} border rounded-lg font-bold font-mono tracking-widest text-lg break-all`}>
                            {analysisResult.recovered_key}
                          </div>
                        </div>
                        <div className="flex items-center">
                          <div className="w-full">
                             <ConfidenceBar score={analysisResult.confidence} label="Cryptanalysis Confidence" />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-[9px] font-mono text-gray-600 uppercase mb-1">Recovered Plaintext</div>
                        <div className="p-4 bg-black/30 border border-white/10 rounded-xl font-mono text-sm text-white break-all max-h-48 overflow-y-auto leading-relaxed">
                          {analysisResult.recovered_plaintext}
                        </div>
                      </div>

                      {analysisResult.ai_reasoning && (
                        <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                          <div className="text-[9px] font-mono text-blue-400 uppercase mb-1 flex items-center gap-1">
                            <ShieldCheck size={12} /> AI Evaluation Reasoning
                          </div>
                          <div className="text-xs font-sans text-blue-100/80 leading-relaxed">
                            "{analysisResult.ai_reasoning}"
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
};

export default VigenereModule;
