import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Key, Play, RotateCcw } from 'lucide-react';
import axios from 'axios';
import TheoryPanel from '../../components/ui/TheoryPanel';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import { useAchievement } from '../../components/ui/AchievementToast';

const THEORY = `
<p>The <strong style="color:#bc13fe">Playfair Cipher</strong> (invented 1854) encrypts pairs of letters (digraphs) using a 5×5 key matrix, making it resistant to simple frequency analysis of single letters.</p>
<br/>
<p>Three rules govern encryption based on the positions of the pair in the matrix:</p>
<ul style="list-style:disc;padding-left:1.5rem;margin-top:0.5rem">
  <li><strong style="color:#00f0ff">Same Row</strong>: Shift each letter right by 1</li>
  <li><strong style="color:#facc15">Same Column</strong>: Shift each letter down by 1</li>
  <li><strong style="color:#00ff41">Rectangle</strong>: Swap to the opposite corners of the rectangle formed</li>
</ul>
`;

const ATTACK = `
<p>Known attacks on Playfair rely on <strong style="color:#ef4444">digraph frequency analysis</strong> and known-plaintext attacks:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li>The 600 possible digraphs still show statistical patterns (TH, HE, IN appear most)</li>
  <li>With sufficient ciphertext (~100+ characters), frequency analysis can reveal the key matrix</li>
  <li>The cipher is symmetric — decryption rules are just the reverse of encryption</li>
</ul>
`;

const DEFENSE = `
<p>Playfair is significantly stronger than Caesar, but modern defenses include:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">Four-Square Cipher</strong>: Uses 4 matrices for stronger diffusion</li>
  <li><strong style="color:#00f0ff">ADFGVX Cipher</strong>: Combined substitution + transposition used in WWI</li>
  <li><strong style="color:#00f0ff">AES</strong>: Operates on 128-bit blocks with multiple rounds of confusion and diffusion</li>
</ul>
`;

const RULE_COLORS: Record<string, string> = {
  'same_row': 'text-cyber-blue border-cyber-blue/40 bg-cyber-blue/5',
  'same_col': 'text-yellow-400 border-yellow-400/40 bg-yellow-400/5',
  'rectangle': 'text-cyber-green border-cyber-green/40 bg-cyber-green/5',
};
const RULE_LABELS: Record<string, string> = {
  'same_row': 'SAME ROW',
  'same_col': 'SAME COL',
  'rectangle': 'RECTANGLE',
};

const PlayfairModule = () => {
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedPair, setHighlightedPair] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const { unlock, Toast } = useAchievement();

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message, type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  const simulate = async (mode: 'encrypt' | 'decrypt') => {
    if (!text || !key) return;
    setIsLoading(true);
    setData(null);
    setLogs([]);
    setHighlightedPair(null);

    addLog(`Mode: ${mode.toUpperCase()}`, 'system');
    addLog(`Keyword: "${key}"`, 'info');
    addLog('Building 5×5 Playfair matrix...', 'info');

    try {
      const response = await axios.post('http://localhost:5000/api/modules/playfair/simulate', { text, key, mode });
      setData(response.data);
      addLog('Matrix constructed successfully.', 'success');
      addLog(`Processing ${response.data.steps?.length} digraph pair(s)...`, 'info');
      response.data.steps?.forEach((step: any, i: number) => {
        addLog(`  Pair ${i + 1}: "${step.pair}" → "${step.result_pair}" [${RULE_LABELS[step.rule] || step.rule}]`, 'warning');
      });
      addLog(`Result: "${response.data.result}"`, 'success');
      unlock('Matrix Operator', 'Simulated a Playfair cipher operation.');
    } catch (err) {
      addLog('Server error during simulation.', 'error');
    }
    setIsLoading(false);
  };

  const reset = () => { setText(''); setKey(''); setData(null); setLogs([]); setHighlightedPair(null); };

  // Determine which matrix cells are highlighted for the selected pair
  const getHighlightedCells = () => {
    if (highlightedPair === null || !data?.steps?.[highlightedPair]) return new Set<string>();
    const step = data.steps[highlightedPair];
    // Find positions in matrix
    const highlighted = new Set<string>();
    const chars = [step.pair[0], step.pair[1], step.result_pair[0], step.result_pair[1]];
    data.matrix.forEach((row: string[], ri: number) => {
      row.forEach((cell: string, ci: number) => {
        if (chars.includes(cell)) highlighted.add(`${ri}-${ci}`);
      });
    });
    return highlighted;
  };
  const highlightedCells = getHighlightedCells();

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Toast />
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <Key className="text-cyber-purple" size={30} />
            Playfair Cipher
          </h2>
          <p className="text-gray-400 text-sm">Digraph substitution with interactive 5×5 key matrix simulation.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-yellow-500/10 text-yellow-500 border border-yellow-500/30">Medium</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 03</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#bc13fe" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Controls */}
        <div className="glass-card p-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-mono font-bold text-cyber-purple uppercase tracking-widest mb-2">Keyword</label>
            <input
              type="text"
              value={key}
              onChange={e => setKey(e.target.value.toUpperCase())}
              className="cyber-input"
              placeholder="CYBERSECURITY"
            />
          </div>
          <div>
            <label className="block text-xs font-mono font-bold text-cyber-purple uppercase tracking-widest mb-2">Text</label>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              className="cyber-input h-28 resize-none"
              placeholder="HELLO WORLD"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => simulate('encrypt')} disabled={isLoading || !text || !key}
              className="py-2.5 font-bold rounded-xl text-sm flex items-center justify-center gap-1.5 transition-all disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #bc13fe, #7c3aed)', color: '#fff', boxShadow: '0 0 20px rgba(188,19,254,0.3)' }}>
              <Play size={14} /> Encrypt
            </button>
            <button onClick={() => simulate('decrypt')} disabled={isLoading || !text || !key}
              className="py-2.5 font-bold rounded-xl text-sm flex items-center justify-center gap-1.5 transition-all border border-cyber-purple/40 text-cyber-purple hover:bg-cyber-purple/10 disabled:opacity-40">
              <RotateCcw size={14} /> Decrypt
            </button>
          </div>
          <button onClick={reset} className="cyber-btn-ghost w-full py-2">Reset</button>

          {/* Rule Legend */}
          <div className="space-y-2 mt-2">
            <div className="text-xs font-mono text-gray-500 uppercase tracking-widest">Rule Legend</div>
            {[['same_row', 'Same Row — Shift Right'], ['same_col', 'Same Col — Shift Down'], ['rectangle', 'Rectangle — Corner Swap']].map(([k, label]) => (
              <div key={k} className={`px-3 py-2 rounded-lg border text-xs font-mono ${RULE_COLORS[k]}`}>{label}</div>
            ))}
          </div>
        </div>

        {/* Visualization */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {data ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Matrix */}
                <div className="glass-card p-5">
                  <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-3">5×5 Key Matrix</div>
                  <div className="inline-grid gap-1.5" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
                    {data.matrix.map((row: string[], ri: number) =>
                      row.map((char: string, ci: number) => {
                        const isHighlighted = highlightedCells.has(`${ri}-${ci}`);
                        return (
                          <motion.div
                            key={`${ri}-${ci}`}
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: (ri * 5 + ci) * 0.02 }}
                            className={`matrix-cell text-base ${
                              isHighlighted
                                ? 'border-cyber-purple text-white bg-cyber-purple/20 shadow-[0_0_12px_rgba(188,19,254,0.4)]'
                                : 'border-white/8 text-gray-400 bg-white/3 hover:border-white/20 hover:text-white'
                            }`}
                          >
                            {char}
                          </motion.div>
                        );
                      })
                    )}
                  </div>
                  {highlightedPair !== null && (
                    <div className="mt-3 text-xs font-mono text-cyber-purple">Highlighted: Pair #{highlightedPair + 1}</div>
                  )}
                </div>

                {/* Steps */}
                <div className="glass-card p-5">
                  <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-3">Digraph Steps</div>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {data.steps?.map((step: any, idx: number) => (
                      <motion.button
                        key={idx}
                        initial={{ opacity: 0, x: 15 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.06 }}
                        onClick={() => setHighlightedPair(highlightedPair === idx ? null : idx)}
                        className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between transition-all ${
                          highlightedPair === idx
                            ? 'border-cyber-purple/50 bg-cyber-purple/10'
                            : 'border-white/5 bg-white/2 hover:border-white/15'
                        }`}
                      >
                        <div className="flex items-center gap-3 font-mono text-sm">
                          <span className="text-gray-500 text-xs w-4">{idx + 1}.</span>
                          <span className="text-white font-bold">{step.pair}</span>
                          <span className="text-gray-600">→</span>
                          <span className="text-cyber-purple font-bold">{step.result_pair}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${RULE_COLORS[step.rule] || 'text-gray-500 border-white/10'}`}>
                          {RULE_LABELS[step.rule] || step.rule}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Result */}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5 border border-cyber-purple/30" style={{ background: 'rgba(188,19,254,0.04)' }}>
                <div className="text-xs font-mono text-cyber-purple uppercase tracking-widest mb-2">Final Output</div>
                <div className="font-mono text-2xl text-white font-bold tracking-wider">{data.result}</div>
              </motion.div>
            </>
          ) : (
            <div className="glass-card p-10 flex items-center justify-center text-gray-600 font-mono min-h-[300px]">
              Enter keyword + text and click Encrypt or Decrypt
            </div>
          )}

          <AttackLog entries={logs} title="playfair-simulation.log" maxHeight="160px" />
        </div>
      </div>
    </div>
  );
};

export default PlayfairModule;
