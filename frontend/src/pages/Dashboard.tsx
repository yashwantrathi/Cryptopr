import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, Target, Activity, Zap, Key, ArrowRight, Trophy,
  Lock, FlaskConical, Box, Search, Share2, TrendingUp, Clock,
  CheckCircle2, Circle
} from 'lucide-react';
import { Link } from 'react-router-dom';

const modules = [
  { name: 'Unknown Cipher Investigator', path: '/investigate', diff: 'Top',      time: 'AI Pipeline', color: '#bc13fe', icon: <Search size={20} />, desc: 'Auto-detect & break unknown ciphers' },
  { name: 'CryptoVault PDF',             path: '/vault',       diff: 'Top',      time: 'AES-CBC',     color: '#bc13fe', icon: <Lock size={20} />,   desc: 'Time-locked encrypted documents' },
  { name: 'Shamir\'s Secret Sharing',    path: '/lab',         diff: 'Research', time: 'GF(257)',     color: '#a855f7', icon: <Share2 size={20} />, desc: 'Split secrets via polynomial math' },
  { name: 'Caesar Brute Force',          path: '/lab',         diff: 'Easy',     time: 'O(26n)',      color: '#00f0ff', icon: <Target size={20} />, desc: 'Exhaustive shift attack on Caesar' },
  { name: 'Frequency Analysis',          path: '/lab',         diff: 'Easy',     time: 'O(n)',        color: '#00ff41', icon: <Activity size={20}/>, desc: 'Letter frequency & chi-squared' },
  { name: 'Vigenère Cryptanalysis',      path: '/lab',         diff: 'Medium',   time: 'O(n²)',       color: '#facc15', icon: <Activity size={20}/>, desc: 'Kasiski test & IoC key recovery' },
  { name: 'Playfair Cipher',             path: '/lab',         diff: 'Medium',   time: 'O(n²)',       color: '#bc13fe', icon: <Key size={20} />,    desc: 'Polybius square digraph cipher' },
  { name: 'Weak RSA Exploit',            path: '/lab',         diff: 'Hard',     time: 'O(√n)',       color: '#ef4444', icon: <Shield size={20} />, desc: 'Trial division factorisation' },
  { name: 'Hash Dictionary Attack',      path: '/lab',         diff: 'Easy',     time: 'O(|dict|)',   color: '#facc15', icon: <Target size={20} />, desc: 'MD5/SHA wordlist cracking' },
  { name: 'DH MITM Attack',              path: '/lab',         diff: 'Hard',     time: 'O(log n)',    color: '#00f0ff', icon: <Activity size={20}/>, desc: 'Man-in-the-middle on key exchange' },
  { name: 'Shamir\'s Secret Sharing',    path: '/lab',         diff: 'Hard',     time: 'O(k²)',       color: '#a855f7', icon: <Lock size={20} />,   desc: 'Polynomial threshold scheme' },
  { name: 'Password Strength',           path: '/lab',         diff: 'Medium',   time: 'O(n)',        color: '#00ff41', icon: <Shield size={20} />, desc: 'Entropy & crack time analysis' },
  { name: 'Image Steganography',         path: '/lab',         diff: 'Medium',   time: 'O(W×H)',      color: '#ec4899', icon: <Zap size={20} />,    desc: 'LSB data hiding in pixels' },
];

const DIFF_COLORS: Record<string, string> = {
  Easy: '#00ff41', Medium: '#facc15', Hard: '#ef4444', Info: '#00f0ff', Top: '#bc13fe', Research: '#a855f7'
};

const achievements = [
  { icon: '🎯', label: 'First Crack!',   desc: 'Complete your first attack',  earned: true },
  { icon: '📊', label: 'Pattern Sleuth', desc: 'Run frequency analysis',       earned: true },
  { icon: '🔑', label: 'Matrix Master',  desc: 'Recover a Hill key matrix',    earned: false },
  { icon: '💥', label: 'Code Breaker',   desc: 'Break RSA factorisation',      earned: false },
  { icon: '🕵️', label: 'MITM Detected',  desc: 'Execute DH man-in-the-middle', earned: false },
  { icon: '🏆', label: 'Full Spectrum',  desc: 'Complete all 10 modules',      earned: false },
];

// Live clock
function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(id); }, []);
  return (
    <span className="font-mono text-[10px] text-gray-600 tabular-nums">
      {time.toLocaleTimeString('en-US', { hour12: false })}
    </span>
  );
}

const Dashboard: React.FC = () => {
  const [hoveredModule, setHoveredModule] = useState<string | null>(null);
  const earnedCount = achievements.filter(a => a.earned).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto py-4">

      {/* ── Hero header ── */}
      <div className="relative overflow-hidden rounded-2xl border border-white/6 p-6 md:p-8"
        style={{ background: 'linear-gradient(135deg, rgba(0,240,255,0.04) 0%, rgba(0,0,0,0) 50%, rgba(188,19,254,0.04) 100%)' }}>
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">All Systems Operational</span>
              <LiveClock />
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-2 tracking-tight">Security Operations Center</h1>
            <p className="text-gray-500 text-sm max-w-xl leading-relaxed">
              10+ live attack modules. Run cryptanalysis on Caesar, RSA, Vigenère, DH & more — all local, all real.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <Link to="/investigate">
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-mono font-bold text-black"
                style={{ background: 'linear-gradient(135deg, #bc13fe, #7e22ce)', boxShadow: '0 0 20px rgba(188,19,254,0.3)' }}>
                <Box size={16} /> AI Investigator
              </motion.button>
            </Link>
            <Link to="/lab">
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-mono font-bold border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 transition-all">
                <Zap size={16} /> Crypto Lab
              </motion.button>
            </Link>
          </div>
        </div>

        {/* Quick stat strip */}
        <div className="relative mt-6 pt-5 border-t border-white/5 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Modules', value: '11', icon: <FlaskConical size={14} />, color: '#00f0ff' },
            { label: 'Cipher Families', value: '5', icon: <Key size={14} />, color: '#bc13fe' },
            { label: 'Badges Earned', value: `${earnedCount}/${achievements.length}`, icon: <Trophy size={14} />, color: '#facc15' },
            { label: 'Avg Complexity', value: 'O(n²)', icon: <TrendingUp size={14} />, color: '#00ff41' },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${s.color}15`, color: s.color }}>
                {s.icon}
              </div>
              <div>
                <div className="font-bold font-mono text-sm text-white">{s.value}</div>
                <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">

        {/* ── Module Grid ── */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-bold text-gray-500 font-mono uppercase tracking-widest flex items-center gap-2">
              <span className="w-1 h-3 rounded-full bg-cyan-400" />
              Active Modules
            </h3>
            <Link to="/lab">
              <span className="text-[10px] font-mono text-cyan-400 hover:text-white transition-colors flex items-center gap-1">
                Open Lab <ArrowRight size={10} />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {modules.map((mod, i) => (
              <Link key={i} to={mod.path}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.035 }}
                  whileHover={{ y: -3 }}
                  onHoverStart={() => setHoveredModule(mod.name)}
                  onHoverEnd={() => setHoveredModule(null)}
                  className="relative p-4 rounded-xl border border-white/5 bg-[#080814] group cursor-pointer overflow-hidden transition-all h-full flex flex-col justify-between"
                  style={{ borderColor: hoveredModule === mod.name ? `${mod.color}40` : 'rgba(255,255,255,0.05)' }}>

                  {/* Color glow on hover */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-xl"
                    style={{ background: `radial-gradient(ellipse at top left, ${mod.color}08, transparent 60%)` }} />

                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center border transition-colors"
                        style={{ color: mod.color, background: `${mod.color}10`, borderColor: `${mod.color}20` }}>
                        {mod.icon}
                      </div>
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded font-mono border"
                        style={{ color: DIFF_COLORS[mod.diff], borderColor: `${DIFF_COLORS[mod.diff]}30`, background: `${DIFF_COLORS[mod.diff]}10` }}>
                        {mod.diff}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white mb-1 leading-snug">{mod.name}</h4>
                    <p className="text-[10px] text-gray-600 leading-relaxed">{mod.desc}</p>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/4">
                    <span className="text-[9px] text-gray-600 font-mono">{mod.time}</span>
                    <div className="w-6 h-6 rounded-full bg-white/4 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                      <ArrowRight size={11} className="text-gray-600 group-hover:text-white transition-colors" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Right Sidebar ── */}
        <div className="space-y-4">

          {/* Achievement badges */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[10px] font-bold text-gray-500 font-mono uppercase tracking-widest flex items-center gap-2">
                <Trophy size={12} className="text-yellow-400" /> Badges
              </h3>
              <span className="text-[9px] font-mono text-gray-600">{earnedCount}/{achievements.length}</span>
            </div>
            {/* Progress bar */}
            <div className="w-full h-1 bg-white/5 rounded-full mb-4 overflow-hidden">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-orange-400"
                initial={{ width: 0 }}
                animate={{ width: `${(earnedCount / achievements.length) * 100}%` }}
                transition={{ duration: 1, delay: 0.3 }} />
            </div>
            <div className="flex flex-col gap-2">
              {achievements.map((ach, i) => (
                <motion.div key={i}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.06 }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-xs font-mono transition-all ${
                    ach.earned
                      ? 'border-yellow-400/25 bg-yellow-400/5 text-white'
                      : 'border-white/4 bg-transparent text-gray-700'
                  }`}>
                  <span className={`text-base ${ach.earned ? '' : 'grayscale opacity-40'}`}>{ach.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className={`font-bold text-[10px] ${ach.earned ? 'text-white' : 'text-gray-700'}`}>{ach.label}</div>
                    <div className="text-[8px] text-gray-600 truncate">{ach.desc}</div>
                  </div>
                  {ach.earned
                    ? <CheckCircle2 size={12} className="text-yellow-400 shrink-0" />
                    : <Circle size={12} className="text-gray-700 shrink-0" />}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Changelog */}
          <div className="glass-card p-5 border-cyan-500/15">
            <h3 className="text-[10px] font-bold text-cyan-400 mb-3 font-mono uppercase tracking-widest flex items-center gap-2">
              <FlaskConical size={12} /> What's New
            </h3>
            <div className="space-y-2">
              {[
                { tag: 'NEW', text: "Shamir's Secret Sharing", color: '#a855f7' },
                { tag: 'NEW', text: 'Vigenère Cryptanalysis', color: '#facc15' },
                { tag: 'UPD', text: 'Investigation Lab UI', color: '#00f0ff' },
                { tag: 'FIX', text: 'AI evaluation fallback', color: '#00ff41' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="px-1.5 py-0.5 rounded text-[8px] font-bold shrink-0"
                    style={{ background: `${item.color}15`, color: item.color, border: `1px solid ${item.color}30` }}>
                    {item.tag}
                  </span>
                  <span className="text-gray-500 truncate">{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* System health */}
          <div className="glass-card p-5 border-red-500/15">
            <h3 className="text-[10px] font-bold text-red-400 mb-3 font-mono uppercase tracking-widest flex items-center gap-2">
              <Activity size={12} /> System Health
            </h3>
            <div className="space-y-2 mb-4">
              {[
                { label: 'Backend API', status: 'Online', color: '#00ff41' },
                { label: 'Cipher Engine', status: 'Ready', color: '#00ff41' },
                { label: 'Investigation', status: 'Ready', color: '#00ff41' },
              ].map(s => (
                <div key={s.label} className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-gray-600">{s.label}</span>
                  <span className="flex items-center gap-1" style={{ color: s.color }}>
                    <span className="w-1 h-1 rounded-full inline-block" style={{ background: s.color }} />
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
            <Link to="/validate">
              <button className="w-full py-2 rounded-xl border border-red-500/25 text-red-400 text-[10px] font-mono font-bold hover:bg-red-500/10 transition-all">
                Run Validation Tests
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
