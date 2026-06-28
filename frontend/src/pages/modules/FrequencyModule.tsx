import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Activity, Play, ArrowRight, ShieldCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';
import axios from 'axios';
import TheoryPanel from '../../components/ui/TheoryPanel';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import ConfidenceBar from '../../components/ui/ConfidenceBar';
import { useAchievement } from '../../components/ui/AchievementToast';

const THEORY = `
<p><strong style="color:#00ff41">Frequency Analysis</strong> exploits the natural non-uniform distribution of letters in any language. In English, certain letters appear far more than others:</p>
<br/>
<p style="font-family:monospace;font-size:0.85rem;color:#aaa"><strong style="color:#facc15">E=12.7%, T=9.1%, A=8.2%, O=7.5%, I=7.0%, N=6.7%, S=6.3%</strong></p>
<br/>
<p>By comparing the frequency distribution of ciphertext letters to expected English frequencies, an analyst can deduce the substitution mapping and recover the plaintext without knowing the key.</p>
`;

const ATTACK = `
<p><strong style="color:#ef4444">The Attack</strong> works by:</p>
<br/>
<ol style="list-style:decimal;padding-left:1.5rem">
  <li>Count how often each letter appears in the ciphertext</li>
  <li>Rank the ciphertext letters by frequency</li>
  <li>Map each to its English equivalent (most frequent = E, next = T, etc.)</li>
  <li>Apply the mapping to reconstruct probable plaintext</li>
</ol>
<br/>
<p>Effective against any simple monoalphabetic substitution cipher. Longer texts yield more accurate mappings.</p>
`;

const DEFENSE = `
<p>Defenses against frequency analysis:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">Polyalphabetic ciphers</strong> (Vigenère): Multiple substitution alphabets flatten the distribution</li>
  <li><strong style="color:#00f0ff">Homophonic substitution</strong>: Multiple ciphertext symbols map to single plaintext letters</li>
  <li><strong style="color:#00f0ff">Modern stream/block ciphers</strong>: Produce output that is computationally indistinguishable from random</li>
</ul>
`;

const standardFrequencies: Record<string, number> = {
  E: 12.7, T: 9.1, A: 8.2, O: 7.5, I: 7.0, N: 6.7, S: 6.3, H: 6.1, R: 6.0,
  D: 4.3, L: 4.0, C: 2.8, U: 2.8, M: 2.4, W: 2.4, F: 2.2, G: 2.0, Y: 2.0,
  P: 1.9, B: 1.5, V: 0.98, K: 0.77, J: 0.15, X: 0.15, Q: 0.095, Z: 0.074
};

const englishRanked = ['E','T','A','O','I','N','S','H','R','D','L','C','U','M','W','F','G','Y','P','B','V','K','J','X','Q','Z'];

const FrequencyModule = () => {
  const [text, setText] = useState('');
  const [chartData, setChartData] = useState<any[]>([]);   // A-Z alphabetical for histogram
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [probablePlaintext, setProbablePlaintext] = useState('');
  const [caesarShift, setCaesarShift] = useState<number | null>(null);
  const [caesarPlaintext, setCaesarPlaintext] = useState('');
  const [caesarChiScore, setCaesarChiScore] = useState<number | null>(null);
  const [aiReasoning, setAiReasoning] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [confidence, setConfidence] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const { unlock, Toast } = useAchievement();

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message, type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  const analyze = async () => {
    if (!text) return;
    setIsAnalyzing(true);
    setLogs([]);
    setChartData([]);
    setMapping({});
    setProbablePlaintext('');
    setCaesarShift(null);
    setCaesarPlaintext('');
    setCaesarChiScore(null);

    addLog('Starting frequency analysis...', 'system');
    addLog(`Ciphertext length: ${text.replace(/[^a-zA-Z]/g, '').length} characters`, 'info');

    try {
      const response = await axios.post('http://localhost:5000/api/modules/frequency/analyze', { text });
      const results: any[] = response.data.results;       // non-zero letters, frequency-sorted
      const histogram: any[] = response.data.histogram;  // all A-Z, alphabetical
      const shift: number = response.data.caesar_shift;
      const chi: number = response.data.caesar_chi_score;
      const caesarPT: string = response.data.caesar_plaintext;
      const aiReas: string = response.data.ai_reasoning;

      setAiReasoning(aiReas);

      // Chart uses alphabetical A-Z histogram with English standard overlay
      const enrichedHistogram = histogram.map((item: any) => ({
        ...item,
        standard: standardFrequencies[item.letter] || 0
      }));
      setChartData(enrichedHistogram);

      addLog('Letter frequency distribution computed.', 'info');

      // === Chi-squared Caesar detection ===
      setCaesarShift(shift);
      setCaesarPlaintext(caesarPT);
      setCaesarChiScore(chi);
      addLog(`Caesar chi-squared detection: best shift = ${shift} (score ${chi})`, 'success');
      addLog(`Caesar decryption: ${caesarPT.slice(0, 40)}${caesarPT.length > 40 ? '...' : ''}`, 'success');

      // === Substitution mapping from frequency ranks ===
      // results only has letters that appear (count > 0), so mapping is clean
      const cipherRanked = results.map((r: any) => r.letter);
      const newMapping: Record<string, string> = {};
      cipherRanked.forEach((cl: string, idx: number) => {
        if (idx < englishRanked.length) newMapping[cl] = englishRanked[idx];
      });
      setMapping(newMapping);

      addLog('Substitution mapping constructed (non-zero letters only).', 'info');
      cipherRanked.slice(0, 5).forEach((cl: string, i: number) => {
        addLog(`  ${cl} (${results[i]?.percentage?.toFixed(1)}%) → ${englishRanked[i]} (${standardFrequencies[englishRanked[i]]}%)`, 'warning');
      });

      // Reconstruct probable plaintext via substitution mapping
      const plain = text.toUpperCase().split('').map(c => {
        if (/[A-Z]/.test(c)) return newMapping[c] || c;
        return c;
      }).join('');
      setProbablePlaintext(plain);
      addLog('Probable plaintext reconstructed via substitution mapping.', 'success');

      // Confidence: higher for longer texts
      const textLen = text.replace(/[^a-zA-Z]/g, '').length;
      const conf = Math.min(92, 30 + textLen * 0.8);
      setConfidence(conf);
      addLog(`Confidence estimate: ${conf.toFixed(1)}%`, 'success');
      unlock('Pattern Sleuth', 'Completed a frequency analysis attack.');
    } catch (err) {
      addLog('Server error during analysis.', 'error');
    }
    setIsAnalyzing(false);
  };

  const replay = async () => {
    if (Object.keys(mapping).length === 0 || isAnalyzing) return;
    setIsAnalyzing(true);
    setLogs([]);
    addLog('--- REPLAY MODE ENGAGED ---', 'system');
    addLog(`Ciphertext length: ${text.replace(/[^a-zA-Z]/g, '').length} characters`, 'info');
    
    await new Promise(r => setTimeout(r, 600));
    addLog('Letter frequency distribution computed.', 'info');
    await new Promise(r => setTimeout(r, 600));
    addLog(`Caesar chi-squared detection: best shift = ${caesarShift} (score ${caesarChiScore})`, 'success');
    addLog(`Caesar decryption: ${caesarPlaintext.slice(0, 40)}${caesarPlaintext.length > 40 ? '...' : ''}`, 'success');
    
    await new Promise(r => setTimeout(r, 600));
    addLog('Substitution mapping constructed (non-zero letters only).', 'info');
    await new Promise(r => setTimeout(r, 600));
    addLog('Probable plaintext reconstructed via substitution mapping.', 'success');
    
    addLog('Replay complete.', 'success');
    setIsAnalyzing(false);
  };

  const clear = () => {
    setText(''); setChartData([]); setMapping({});
    setProbablePlaintext(''); setLogs([]); setConfidence(0);
    setCaesarShift(null); setCaesarPlaintext(''); setCaesarChiScore(null);
    setAiReasoning('');
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Toast />
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <Activity className="text-cyber-green" size={30} />
            Frequency Analysis
          </h2>
          <p className="text-gray-400 text-sm">Statistical cryptanalysis exploiting letter distribution in ciphertext.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-cyber-green/10 text-cyber-green border border-cyber-green/30">Easy</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 02</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#00ff41" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Controls */}
        <div className="flex flex-col gap-4">
          <div className="glass-card p-5">
            <label className="block text-xs font-mono font-bold text-cyber-green uppercase tracking-widest mb-2">Ciphertext Input</label>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              className="cyber-input h-36 resize-none"
              placeholder="Paste monoalphabetic ciphertext here..."
            />
            <div className="flex flex-col gap-2 mt-3">
              <div className="flex gap-2">
                <button onClick={analyze} disabled={isAnalyzing || !text} className="cyber-btn-primary flex-1 py-2 text-sm" style={{background:'linear-gradient(135deg,#00ff41,#00c030)'}}>
                  <Play size={16} /> {isAnalyzing ? 'Analyzing...' : 'Analyze'}
                </button>
                {Object.keys(mapping).length > 0 && (
                  <button onClick={replay} disabled={isAnalyzing} className="cyber-btn-ghost px-4 py-2 text-cyber-green">
                    Replay
                  </button>
                )}
                <button onClick={clear} disabled={isAnalyzing} className="cyber-btn-ghost px-4 py-2">
                  Reset
                </button>
              </div>
            </div>
          </div>

          {confidence > 0 && <ConfidenceBar score={confidence} label="Mapping Confidence" />}

          {/* Letter Mapping Table */}
          {Object.keys(mapping).length > 0 && (
            <div className="glass-card p-5">
              <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-3">Letter Mapping</div>
              <div className="grid grid-cols-4 gap-1 max-h-52 overflow-y-auto pr-1">
                {Object.entries(mapping).map(([cipher, plain]) => (
                  <motion.div
                    key={cipher}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center gap-1 p-1.5 bg-white/3 border border-white/5 rounded-lg font-mono text-xs"
                  >
                    <span className="text-cyber-purple font-bold">{cipher}</span>
                    <ArrowRight size={8} className="text-gray-600" />
                    <span className="text-cyber-green font-bold">{plain}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Charts & Output */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Bar Chart */}
          <div className="glass-card p-5">
            <h3 className="text-base font-bold text-white mb-4 border-b border-white/5 pb-3">Letter Frequency Histogram</h3>
            <div className="h-[260px]">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                    <XAxis dataKey="letter" stroke="#555" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                    <YAxis stroke="#555" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: 'rgba(10,10,20,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar dataKey="percentage" name="Ciphertext %" radius={[4,4,0,0]}>
                      {chartData.map((entry, i) => (
                        <Cell key={i} fill={entry.percentage > (entry.standard * 1.4) ? '#bc13fe' : entry.percentage > entry.standard ? '#00ff41' : '#00f0ff'} />
                      ))}
                    </Bar>
                    <Bar dataKey="standard" name="English Avg %" fill="rgba(255,255,255,0.12)" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-600 font-mono text-sm">
                  Input text to generate frequency histogram
                </div>
              )}
            </div>
          </div>

          {/* Caesar Shift Detection — chi-squared best-fit */}
          {caesarShift !== null && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card p-5 border border-yellow-400/30">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                <span className="text-xs font-mono text-yellow-400 font-bold uppercase tracking-widest">Caesar Shift Detection (Chi-Squared)</span>
                <span className="ml-auto text-xs font-mono bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 px-2 py-0.5 rounded-full">Shift {caesarShift} · χ²={caesarChiScore}</span>
              </div>
              <div className="font-mono text-sm break-all leading-7 bg-black/20 p-4 rounded-xl border border-white/5 shadow-inner">
                {caesarPlaintext.split('').map((char, idx) => (
                  <span key={idx} className={/[A-Z]/.test(char) ? 'text-yellow-300 font-bold text-[15px]' : 'text-gray-500'}>
                    {char}
                  </span>
                ))}
              </div>

              {aiReasoning && (
                <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <div className="text-[9px] font-mono text-blue-400 uppercase mb-1 flex items-center gap-1">
                    <ShieldCheck size={12} /> AI Evaluation Reasoning
                  </div>
                  <div className="text-xs font-sans text-blue-100/80 leading-relaxed">
                    "{aiReasoning}"
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-500 mt-2">Best-fit Caesar shift via chi-squared fitness scoring — most accurate for monoalphabetic Caesar ciphers.</p>
            </motion.div>
          )}

          {/* Probable Plaintext (Substitution mapping) */}
          {probablePlaintext && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card p-5 border border-cyber-green/20">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-cyber-green animate-pulse" />
                <span className="text-xs font-mono text-cyber-green font-bold uppercase tracking-widest">Statistical Substitution (Frequency Mapping)</span>
              </div>
              <div className="font-mono text-sm break-all leading-7 bg-black/20 p-4 rounded-xl border border-white/5 shadow-inner">
                {probablePlaintext.slice(0, 300).split('').map((char, idx) => (
                  <span key={idx} className={/[A-Z]/.test(char) ? 'text-cyber-green font-bold text-[15px]' : 'text-gray-500'}>
                    {char}
                  </span>
                ))}
                {probablePlaintext.length > 300 ? <span className="text-cyber-green">...</span> : ''}
              </div>
              <p className="text-xs text-gray-500 mt-2">Statistical approximation — works best on longer texts (500+ chars). Short texts yield low accuracy.</p>
            </motion.div>
          )}

          <AttackLog entries={logs} title="frequency-analysis.log" maxHeight="180px" />
        </div>
      </div>
    </div>
  );
};

export default FrequencyModule;
