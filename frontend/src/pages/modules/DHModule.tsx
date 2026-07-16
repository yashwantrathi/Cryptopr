import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRightLeft, User, Eye, Play, ShieldCheck, ShieldAlert } from 'lucide-react';
import axios from 'axios';
import TheoryPanel from '../../components/ui/TheoryPanel';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import { useAchievement } from '../../components/ui/AchievementToast';

const THEORY = `
<p><strong style="color:#00f0ff">Diffie-Hellman (1976)</strong> allows two parties to establish a shared secret over an insecure channel without transmitting the secret itself, using the discrete logarithm problem.</p>
<br/>
<p style="font-family:monospace;font-size:0.82rem;background:rgba(0,240,255,0.06);padding:8px;border-radius:8px">
  Alice computes: <strong>A = g^a mod p</strong><br/>
  Bob computes: <strong>B = g^b mod p</strong><br/>
  Shared secret: <strong>s = B^a mod p = A^b mod p</strong>
</p>
`;

const ATTACK = `
<p>A <strong style="color:#ef4444">Man-In-The-Middle (MITM) Attack</strong> occurs when Eve intercepts and replaces the public values A and B with her own value E = g^e mod p.</p>
<br/>
<p>Eve then establishes <strong>two separate session keys</strong>:</p>
<ul style="list-style:disc;padding-left:1.5rem;margin-top:0.5rem">
  <li>With Alice: <code>s₁ = A^e mod p</code></li>
  <li>With Bob: <code>s₂ = B^e mod p</code></li>
</ul>
<br/>
<p>Alice and Bob each believe they share a key with the other, but Eve can read and modify all traffic.</p>
`;

const DEFENSE = `
<p>MITM attack defenses:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">Certificate Authorities (PKI)</strong>: Authenticate public keys via trusted third parties (TLS/HTTPS)</li>
  <li><strong style="color:#00f0ff">Key pinning</strong>: Pre-trust specific public keys</li>
  <li><strong style="color:#00f0ff">Authenticated DH (STS protocol)</strong>: Sign DH values with long-term keys</li>
  <li><strong style="color:#00f0ff">Perfect Forward Secrecy</strong>: Generate ephemeral DH keys per session</li>
</ul>
`;



const DHModule = () => {
  const [p, setP] = useState(23);
  const [g, setG] = useState(5);
  const [a, setA] = useState(6);
  const [b, setB] = useState(15);
  const [mode, setMode] = useState<'normal' | 'mitm'>('normal');
  const [data, setData] = useState<any>(null);
  const [step, setStep] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const { unlock, Toast } = useAchievement();

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message, type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  const simulate = async () => {
    setStep(0);
    setData(null);
    setLogs([]);
    addLog(`DH Parameters: p=${p}, g=${g}`, 'system');
    addLog(`Alice's private key: a=${a}`, 'info');
    addLog(`Bob's private key: b=${b}`, 'info');
    addLog(`Mode: ${mode === 'mitm' ? 'MITM ATTACK (Eve intercepting)' : 'Normal Exchange'}`, mode === 'mitm' ? 'warning' : 'info');

    try {
      const response = await axios.post('http://localhost:5000/api/modules/dh/simulate', { p, g, a, b });
      setData(response.data);

      // Step through
      const stepMessages = [
        ['Alice computes A = g^a mod p = ' + response.data.normal.A_public, 'info'],
        ['Bob computes B = g^b mod p = ' + response.data.normal.B_public, 'info'],
        ...(mode === 'mitm' ? [
          ['Eve computes E = g^e mod p = ' + response.data.mitm.Eve_public, 'warning'],
          ['Eve intercepts! Sends E to both Alice and Bob.', 'error'],
          ['Eve computes secret with Alice: ' + response.data.mitm.Eve_computed_secret_with_Alice, 'error'],
          ['Eve computes secret with Bob: ' + response.data.mitm.Eve_computed_secret_with_Bob, 'error'],
          ['Alice thinks secret = ' + response.data.mitm.Alice_computed_secret + ' (actually shared with Eve!)', 'error'],
          ['Bob thinks secret = ' + response.data.mitm.Bob_computed_secret + ' (actually shared with Eve!)', 'error'],
          ['CHANNEL COMPROMISED — Eve can decrypt ALL traffic.', 'error'],
        ] as [string, LogEntry['type']][] : [
          ['Alice computes secret: B^a mod p = ' + response.data.normal.shared_secret, 'success'],
          ['Bob computes secret: A^b mod p = ' + response.data.normal.shared_secret, 'success'],
          ['SECURE: Alice and Bob share key = ' + response.data.normal.shared_secret, 'success'],
        ] as [string, LogEntry['type']][]),
      ];

      for (const [msg, type] of stepMessages) {
        addLog(msg as string, type as LogEntry['type']);
        await new Promise(r => setTimeout(r, 400));
      }

      setStep(mode === 'mitm' ? 5 : 4);
      if (mode === 'mitm') {
        unlock('MITM Detected!', 'Observed an active man-in-the-middle attack on DH.');
      } else {
        unlock('Key Established!', 'Witnessed a successful DH key exchange.');
      }
    } catch (err) {
      addLog('Server error.', 'error');
    }
  };

  const isCompromised = mode === 'mitm' && step >= 3;

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Toast />
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <ArrowRightLeft className="text-cyber-blue" size={30} />
            Diffie-Hellman MITM
          </h2>
          <p className="text-gray-400 text-sm">Interactive visualization of DH key exchange and active interception.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-red-500/10 text-red-500 border border-red-500/30">Hard</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 07</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#00f0ff" />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Controls */}
        <div className="glass-card p-5 flex flex-col gap-4">
          <div className="text-xs font-mono text-gray-500 uppercase tracking-widest">Parameters</div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Prime (p)', val: p, set: setP, color: 'text-gray-300' },
              { label: 'Base (g)', val: g, set: setG, color: 'text-gray-300' },
              { label: "Alice's a", val: a, set: setA, color: 'text-blue-400' },
              { label: "Bob's b", val: b, set: setB, color: 'text-green-400' },
            ].map(({ label, val, set, color }) => (
              <div key={label}>
                <label className={`block text-[10px] font-mono font-bold uppercase tracking-wider mb-1 ${color}`}>{label}</label>
                <input type="number" value={val} onChange={e => set(parseInt(e.target.value) || 0)}
                  className="cyber-input py-2 text-center" />
              </div>
            ))}
          </div>

          <div>
            <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Scenario</div>
            <div className="flex gap-1.5 bg-black/30 p-1 rounded-xl">
              {[
                { id: 'normal' as const, label: 'Secure', color: 'bg-cyber-blue text-black' },
                { id: 'mitm' as const, label: 'MITM', color: 'bg-red-500 text-white' },
              ].map(s => (
                <button key={s.id} onClick={() => { setMode(s.id); setStep(0); setData(null); setLogs([]); }}
                  className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${
                    mode === s.id ? s.color : 'text-gray-500 hover:text-gray-300'
                  }`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <button onClick={simulate}
            className={`w-full py-2.5 font-bold rounded-xl flex items-center justify-center gap-2 transition-all ${
              mode === 'mitm'
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]'
                : 'bg-cyber-blue hover:bg-white text-black shadow-[0_0_20px_rgba(0,240,255,0.3)]'
            }`}>
            <Play size={16} /> Simulate Exchange
          </button>
        </div>

        {/* Network Visualization */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className={`glass-card p-5 min-h-[340px] relative overflow-hidden flex flex-col transition-all ${
            isCompromised ? 'bg-red-500/5' : ''
          }`}>
            {/* Status badge */}
            {data && (
              <div className={`absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold font-mono ${
                isCompromised ? 'bg-red-500/20 border border-red-500/50 text-red-400' : 'bg-cyber-green/20 border border-cyber-green/50 text-cyber-green'
              }`}>
                {isCompromised ? <ShieldAlert size={12} /> : <ShieldCheck size={12} />}
                {isCompromised ? 'COMPROMISED' : 'SECURE'}
              </div>
            )}

            <h3 className="text-base font-bold text-white mb-6">Network Visualization</h3>

            <div className="flex-1 flex items-center justify-around px-4 relative">
              {/* Alice */}
              <div className="flex flex-col items-center w-36 z-10">
                <motion.div
                  animate={data ? { y: [0, -4, 0] } : {}}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  className="w-16 h-16 rounded-full bg-white border-2 border-black shadow-[4px_4px_0px_#111111] flex items-center justify-center text-blue-600"
                >
                  <User size={28} />
                </motion.div>
                <h4 className="font-bold text-blue-700 mt-3 mb-2">Alice</h4>
                <div className="w-full p-2.5 bg-white border-2 border-black shadow-[4px_4px_0px_#111111] rounded-xl text-[11px] font-mono space-y-1">
                  <div className="text-gray-500">a = <span className="text-blue-600 font-bold">{a}</span></div>
                  {data && <div>A = <span className="font-bold text-black">{data.normal.A_public}</span></div>}
                  {data && step >= 4 && (
                    <div className={`pt-1 mt-1 border-t border-black/10 font-bold ${isCompromised ? 'text-red-600' : 'text-green-700'}`}>
                      Secret = {isCompromised ? data.mitm.Alice_computed_secret : data.normal.shared_secret}
                      {isCompromised && <div className="text-[9px] text-red-500 font-normal mt-0.5">← Shared with Eve!</div>}
                    </div>
                  )}
                </div>
              </div>

              {/* Connection lines */}
              <div className="absolute inset-0 flex items-center pointer-events-none">
                {data && (
                  <>
                    {/* Alice → Bob line */}
                    <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 0 }}>
                      <line x1="20%" y1="50%" x2="80%" y2="50%"
                        stroke={isCompromised ? '#ef4444' : '#111111'}
                        strokeWidth="2" strokeDasharray="8,6" />
                    </svg>

                    {/* Animated packets */}
                    {step >= 1 && !isCompromised && (
                      <>
                        <motion.div
                          initial={{ left: '20%' }} animate={{ left: '75%' }}
                          transition={{ duration: 2, delay: 0 }}
                          className="absolute top-[40%] px-2 py-1 bg-white border-2 border-black shadow-[2px_2px_0px_#111111] rounded text-[10px] font-mono font-bold text-blue-700 z-20"
                        >A={data.normal.A_public}</motion.div>
                        <motion.div
                          initial={{ right: '20%' }} animate={{ right: '75%' }}
                          transition={{ duration: 2, delay: 0.5 }}
                          className="absolute top-[58%] px-2 py-1 bg-white border-2 border-black shadow-[2px_2px_0px_#111111] rounded text-[10px] font-mono font-bold text-green-700 z-20"
                        >B={data.normal.B_public}</motion.div>
                      </>
                    )}
                    {step >= 1 && isCompromised && (
                      <>
                        <motion.div
                          initial={{ left: '20%' }} animate={{ left: '45%' }}
                          transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                          className="absolute top-[35%] px-2 py-1 bg-white border-2 border-black shadow-[2px_2px_0px_#111111] rounded text-[10px] font-mono font-bold text-blue-700 z-20"
                        >A={data.normal.A_public}</motion.div>
                        <motion.div
                          initial={{ right: '20%' }} animate={{ right: '45%' }}
                          transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                          className="absolute top-[60%] px-2 py-1 bg-white border-2 border-black shadow-[2px_2px_0px_#111111] rounded text-[10px] font-mono font-bold text-green-700 z-20"
                        >B={data.normal.B_public}</motion.div>
                        
                        {step >= 2 && (
                          <>
                            <motion.div
                              initial={{ left: '45%' }} animate={{ left: '20%' }}
                              transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                              className="absolute top-[45%] px-2 py-1 bg-white border-2 border-black shadow-[2px_2px_0px_#111111] rounded text-[10px] font-mono font-bold text-red-600 z-20"
                            >E={data.mitm.Eve_public}</motion.div>
                            <motion.div
                              initial={{ right: '45%' }} animate={{ right: '20%' }}
                              transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                              className="absolute top-[45%] px-2 py-1 bg-white border-2 border-black shadow-[2px_2px_0px_#111111] rounded text-[10px] font-mono font-bold text-red-600 z-20"
                            >E={data.mitm.Eve_public}</motion.div>
                          </>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>

              {/* Eve (MITM) */}
              <AnimatePresence>
                {mode === 'mitm' && (
                  <motion.div
                    initial={{ opacity: 0, y: -30, scale: 0 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0 }}
                    className="flex flex-col items-center w-36 z-20 absolute left-1/2 -translate-x-1/2 top-4"
                  >
                    <motion.div
                      animate={{ y: [0, -4, 0] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                      className="w-16 h-16 rounded-xl bg-white border-2 border-black shadow-[4px_4px_0px_#111111] flex items-center justify-center text-red-600"
                    >
                      <Eye size={28} />
                    </motion.div>
                    <h4 className="font-bold text-red-600 mt-2 mb-2 text-sm">Eve (MITM)</h4>
                    {data && (
                      <div className="w-full p-2 bg-white border-2 border-black shadow-[4px_4px_0px_#111111] rounded-xl text-[10px] font-mono space-y-1">
                        <div className="text-gray-500">e = <span className="text-red-500 font-bold">4</span></div>
                        <div>E = <span className="font-bold text-black">{data.mitm.Eve_public}</span></div>
                        {step >= 4 && (
                          <div className="pt-1 border-t border-black/10 text-red-600 font-bold space-y-0.5">
                            <div>K_Alice = {data.mitm.Eve_computed_secret_with_Alice}</div>
                            <div>K_Bob = {data.mitm.Eve_computed_secret_with_Bob}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bob */}
              <div className="flex flex-col items-center w-36 z-10">
                <motion.div
                  animate={data ? { y: [0, -4, 0] } : {}}
                  transition={{ repeat: Infinity, duration: 2, delay: 0.5, ease: "easeInOut" }}
                  className="w-16 h-16 rounded-full bg-white border-2 border-black shadow-[4px_4px_0px_#111111] flex items-center justify-center text-green-600"
                >
                  <User size={28} />
                </motion.div>
                <h4 className="font-bold text-green-700 mt-3 mb-2">Bob</h4>
                <div className="w-full p-2.5 bg-white border-2 border-black shadow-[4px_4px_0px_#111111] rounded-xl text-[11px] font-mono space-y-1">
                  <div className="text-gray-500">b = <span className="text-green-600 font-bold">{b}</span></div>
                  {data && <div>B = <span className="font-bold text-black">{data.normal.B_public}</span></div>}
                  {data && step >= 4 && (
                    <div className={`pt-1 mt-1 border-t border-black/10 font-bold ${isCompromised ? 'text-red-600' : 'text-green-700'}`}>
                      Secret = {isCompromised ? data.mitm.Bob_computed_secret : data.normal.shared_secret}
                      {isCompromised && <div className="text-[9px] text-red-500 font-normal mt-0.5">← Shared with Eve!</div>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* No data state */}
            {!data && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-600 font-mono text-sm">
                Set parameters and click Simulate Exchange
              </div>
            )}
          </div>

          <AttackLog entries={logs} title="dh-exchange.log" maxHeight="200px" />
        </div>
      </div>
    </div>
  );
};

export default DHModule;
