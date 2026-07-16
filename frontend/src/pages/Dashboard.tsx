import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Target, Activity, Zap, Key,
  Lock, FlaskConical, Share2, TrendingUp,
  CheckCircle2, Circle, ArrowRight, Trophy, Box
} from 'lucide-react';
import { Link } from 'react-router-dom';

/* ═══════════════════════════════════════════════════════════
   DATA
═══════════════════════════════════════════════════════════ */

const modules = [
  { name: 'CryptoVault PDF',          path: '/vault',                 diff: 'Top',      time: 'AES-CBC',   color: '#ff3d81', icon: <Lock size={18} />,      desc: 'Time-locked encrypted documents' },
  { name: "Shamir's Secret Sharing",  path: '/lab?tab=secret-sharing',diff: 'Research', time: 'GF(257)',   color: '#c8a2ff', icon: <Share2 size={18} />,    desc: 'Split secrets via polynomial math' },
  { name: 'Caesar Brute Force',       path: '/lab?tab=caesar',        diff: 'Easy',     time: 'O(26n)',    color: '#3ddc97', icon: <Target size={18} />,    desc: 'Exhaustive shift attack on Caesar' },
  { name: 'Frequency Analysis',       path: '/lab?tab=frequency',     diff: 'Easy',     time: 'O(n)',      color: '#3ddc97', icon: <Activity size={18} />,  desc: 'Letter frequency & chi-squared' },
  { name: 'Vigenère Cryptanalysis',   path: '/lab?tab=vigenere',      diff: 'Medium',   time: 'O(n²)',     color: '#ffd23f', icon: <Activity size={18} />,  desc: 'Kasiski test & IoC key recovery' },
  { name: 'Playfair Cipher',          path: '/lab?tab=playfair',      diff: 'Medium',   time: 'O(n²)',     color: '#ff3d81', icon: <Key size={18} />,       desc: 'Polybius square digraph cipher' },
  { name: 'Weak RSA Exploit',         path: '/lab?tab=rsa',           diff: 'Hard',     time: 'O(√n)',     color: '#ff6b5e', icon: <Shield size={18} />,    desc: 'Trial division factorisation' },
  { name: 'Hash Dictionary Attack',   path: '/lab?tab=hash',          diff: 'Easy',     time: 'O(|dict|)', color: '#ffd23f', icon: <Target size={18} />,    desc: 'MD5/SHA wordlist cracking' },
  { name: 'DH MITM Attack',           path: '/lab?tab=dh',            diff: 'Hard',     time: 'O(log n)',  color: '#ff6b5e', icon: <Activity size={18} />,  desc: 'Man-in-the-middle on key exchange' },
  { name: 'Password Strength',        path: '/lab?tab=password',      diff: 'Medium',   time: 'O(n)',      color: '#ffd23f', icon: <Shield size={18} />,    desc: 'Entropy & crack time analysis' },
  { name: 'Image Steganography',      path: '/lab?tab=steganography', diff: 'Medium',   time: 'O(W×H)',    color: '#ff3d81', icon: <Zap size={18} />,       desc: 'LSB data hiding in pixels' },
];

const DIFF_COLORS: Record<string, string> = {
  Easy: '#3ddc97', Medium: '#ffd23f', Hard: '#ff6b5e', Top: '#ff3d81', Research: '#c8a2ff'
};
const DIFF_TEXT: Record<string, string> = {
  Easy: '#111111', Medium: '#111111', Hard: '#fdf9f0', Top: '#fdf9f0', Research: '#111111'
};

const achievements = [
  { icon: '🎯', label: 'First Crack!',  desc: 'Complete your first attack',       earned: true },
  { icon: '📊', label: 'Pattern Sleuth',desc: 'Run frequency analysis',            earned: true },
  { icon: '🔑', label: 'Matrix Master', desc: 'Recover a Hill key matrix',         earned: false },
  { icon: '💥', label: 'Code Breaker',  desc: 'Break RSA factorisation',           earned: false },
  { icon: '🕵️', label: 'MITM Detected',desc: 'Execute DH man-in-the-middle',      earned: false },
  { icon: '🏆', label: 'Full Spectrum', desc: 'Complete all 10 modules',           earned: false },
];

const kpiData = [
  { label: 'Total Analyses',    metric: '1,247', delta: '↑ 12%', up: true,  color: '#ff3d81', Icon: FlaskConical },
  { label: 'Active Ciphers',    metric: '89',    delta: '↓ 3%',  up: false, color: '#ffd23f', Icon: Key },
  { label: 'Decryption Rate',   metric: '94.2%', delta: '↑ 8%',  up: true,  color: '#3ddc97', Icon: TrendingUp },
  { label: 'Processing Speed',  metric: '2.4s',  delta: '↓ 2%',  up: false, color: '#c8a2ff', Icon: Zap },
];

const barData = [
  { label: 'Caesar',   value: 87, color: '#ff3d81' },
  { label: 'Vigenère', value: 63, color: '#c8a2ff' },
  { label: 'Hill',     value: 45, color: '#ff3d81' },
  { label: 'RSA',      value: 72, color: '#c8a2ff' },
  { label: 'Playfair', value: 38, color: '#ff3d81' },
  { label: 'DH',       value: 55, color: '#c8a2ff' },
  { label: 'Stego',    value: 29, color: '#ff3d81' },
];

const topModules = [
  { name: 'Caesar Brute Force',     pct: 87, color: '#3ddc97' },
  { name: 'RSA Exploit',            pct: 72, color: '#ffd23f' },
  { name: 'Vigenère Analysis',      pct: 63, color: '#ff3d81' },
  { name: 'DH MITM',                pct: 55, color: '#c8a2ff' },
];

const activityData = [
  { cipher: 'Caesar Cipher',        user: 'alice.dev',     ts: '22:14:03', status: 'Completed' },
  { cipher: 'RSA Weak Key',         user: 'bob.crypto',    ts: '22:11:47', status: 'Active' },
  { cipher: 'Vigenère Kasiski',     user: 'carol.sec',     ts: '22:09:22', status: 'Completed' },
  { cipher: 'Hash Dictionary',      user: 'dave.forensic', ts: '22:06:58', status: 'Pending' },
  { cipher: 'Steganography LSB',    user: 'eve.analyst',   ts: '22:03:11', status: 'Error' },
  { cipher: 'DH MITM Attack',       user: 'frank.ops',     ts: '21:59:44', status: 'Active' },
];

const STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  Completed: { bg: '#3ddc97', color: '#111111', border: '#111111' },
  Active:    { bg: '#c8a2ff', color: '#111111', border: '#111111' },
  Pending:   { bg: '#ffd23f', color: '#111111', border: '#111111' },
  Error:     { bg: '#ff6b5e', color: '#fdf9f0', border: '#111111' },
};

/* ═══════════════════════════════════════════════════════════
   SUB-COMPONENTS
═══════════════════════════════════════════════════════════ */

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '11px', color: '#111111', opacity: 0.5 }}>
      {time.toLocaleTimeString('en-US', { hour12: false })}
    </span>
  );
}

/* Inline SVG Donut Chart */
function DonutChart() {
  const segments = [
    { pct: 35, color: '#ff3d81' },
    { pct: 28, color: '#c8a2ff' },
    { pct: 22, color: '#ffd23f' },
    { pct: 15, color: '#3ddc97' },
  ];
  const r = 36;
  const circ = 2 * Math.PI * r;
  let cumPct = 0;

  return (
    <div className="flex items-center gap-4">
      <svg width="92" height="92" viewBox="0 0 92 92">
        <circle cx="46" cy="46" r={r} fill="none" stroke="rgba(17,17,17,0.08)" strokeWidth="12" />
        {segments.map((seg, i) => {
          const dash = (seg.pct / 100) * circ;
          const gap = circ - dash;
          const offset = circ * (1 - cumPct / 100);
          cumPct += seg.pct;
          return (
            <circle
              key={i}
              cx="46" cy="46" r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="12"
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={offset}
              strokeLinecap="butt"
              style={{ transform: 'rotate(-90deg)', transformOrigin: '46px 46px' }}
            />
          );
        })}
        <circle cx="46" cy="46" r={r} fill="none" stroke="#111111" strokeWidth="1.5" opacity="0.15" />
      </svg>
      <div className="space-y-1.5">
        {[
          { label: 'Caesar',   pct: 35, color: '#ff3d81' },
          { label: 'Vigenère', pct: 28, color: '#c8a2ff' },
          { label: 'RSA',      pct: 22, color: '#ffd23f' },
          { label: 'Others',   pct: 15, color: '#3ddc97' },
        ].map(d => (
          <div key={d.label} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: d.color, border: '1px solid #111111' }} />
            <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '11px', fontWeight: 600, color: '#111111', opacity: 0.7 }}>
              {d.label}
            </span>
            <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#111111', opacity: 0.5, marginLeft: 'auto' }}>
              {d.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════ */

const Dashboard: React.FC = () => {
  const [hoveredModule, setHoveredModule] = useState<string | null>(null);
  const [animatedBars, setAnimatedBars] = useState(false);
  const earnedCount = achievements.filter(a => a.earned).length;

  useEffect(() => {
    const t = setTimeout(() => setAnimatedBars(true), 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">

      {/* ── HERO STRIP ────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="nb-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        style={{ background: '#111111' }}
      >
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="w-2 h-2 rounded-full bg-[#3ddc97] animate-pulse" />
            <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#3ddc97', letterSpacing: '0.12em' }}>
              ALL SYSTEMS OPERATIONAL
            </span>
            <LiveClock />
          </div>
          <h2 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '26px', color: '#fdf9f0', letterSpacing: '-0.02em' }}>
            Security Operations Center
          </h2>
          <p style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '13px', color: 'rgba(253,249,240,0.5)', marginTop: '4px', fontWeight: 500 }}>
            11 live attack modules · Caesar, RSA, Vigenère, DH &amp; more — all local, all real
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link to="/investigate">
            <button
              className="nb-btn"
              style={{ background: '#ff3d81', color: '#fdf9f0', border: '2px solid rgba(253,249,240,0.3)', boxShadow: '4px 4px 0px 0px rgba(253,249,240,0.2)' }}
            >
              <Box size={14} /> AI INVESTIGATOR
            </button>
          </Link>
          <Link to="/lab">
            <button
              className="nb-btn"
              style={{ background: 'transparent', color: '#fdf9f0', border: '2px solid rgba(253,249,240,0.25)', boxShadow: '4px 4px 0px 0px rgba(253,249,240,0.1)' }}
            >
              <Zap size={14} /> CRYPTO LAB
            </button>
          </Link>
        </div>
      </motion.div>

      {/* ── KPI GRID ──────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiData.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="nb-card p-5"
          >
            <div className="flex items-start justify-between mb-4">
              {/* Icon Box */}
              <div
                className="nb-icon-box"
                style={{ background: kpi.color }}
              >
                <kpi.Icon size={18} color="#111111" />
              </div>
              {/* Delta pill */}
              <span
                className="nb-pill"
                style={{
                  background: kpi.up ? '#3ddc97' : '#ff6b5e',
                  color: kpi.up ? '#111111' : '#fdf9f0',
                }}
              >
                {kpi.delta}
              </span>
            </div>
            <div
              style={{
                fontFamily: 'Archivo Black, sans-serif',
                fontSize: '30px',
                color: '#111111',
                lineHeight: 1,
                marginBottom: '6px',
              }}
            >
              {kpi.metric}
            </div>
            <div
              style={{
                fontFamily: 'Space Grotesk, sans-serif',
                fontWeight: 600,
                fontSize: '13px',
                color: '#111111',
                opacity: 0.55,
              }}
            >
              {kpi.label}
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── ANALYTICS SECTION ─────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

        {/* Left 2/3: Bar Chart */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="xl:col-span-2 nb-card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3
                style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '16px', color: '#111111', letterSpacing: '-0.01em' }}
              >
                CIPHER ACTIVITY
              </h3>
              <p style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '12px', color: '#111111', opacity: 0.45, marginTop: '2px', fontWeight: 500 }}>
                Analyses by cipher type this week
              </p>
            </div>
            <div
              className="nb-pill"
              style={{ background: '#ffd23f', color: '#111111' }}
            >
              LIVE
            </div>
          </div>

          {/* Bar Chart */}
          <div className="flex items-end gap-3 h-48">
            {barData.map((bar, i) => (
              <div key={bar.label} className="flex-1 flex flex-col items-center gap-2">
                {/* Value label */}
                <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#111111', opacity: 0.55 }}>
                  {bar.value}
                </span>
                {/* Bar */}
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: animatedBars ? `${(bar.value / 100) * 160}px` : 0 }}
                  transition={{ delay: 0.4 + i * 0.07, duration: 0.5, ease: 'easeOut' }}
                  style={{
                    width: '100%',
                    background: bar.color,
                    border: '2px solid #111111',
                    borderRadius: '6px 6px 0 0',
                    minHeight: '4px',
                  }}
                />
                {/* Label */}
                <span
                  style={{
                    fontFamily: 'Space Mono, monospace',
                    fontSize: '9px',
                    color: '#111111',
                    opacity: 0.6,
                    textAlign: 'center',
                    letterSpacing: '0.04em',
                  }}
                >
                  {bar.label}
                </span>
              </div>
            ))}
          </div>

          {/* X-axis baseline */}
          <div style={{ height: '2px', background: '#111111', marginTop: '2px', borderRadius: '1px' }} />
        </motion.div>

        {/* Right 1/3: Stacked cards */}
        <div className="space-y-4">

          {/* Donut Chart card */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35 }}
            className="nb-card p-5"
          >
            <h3
              style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '14px', color: '#111111', marginBottom: '14px', letterSpacing: '-0.01em' }}
            >
              LEAD CIPHERS
            </h3>
            <DonutChart />
          </motion.div>

          {/* Top Modules Progress card */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.45 }}
            className="nb-card p-5"
          >
            <h3
              style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '14px', color: '#111111', marginBottom: '14px', letterSpacing: '-0.01em' }}
            >
              TOP MODULES
            </h3>
            <div className="space-y-3">
              {topModules.map((mod, i) => (
                <div key={mod.name}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '12px', fontWeight: 600, color: '#111111' }}>
                      {mod.name}
                    </span>
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#111111', opacity: 0.5 }}>
                      {mod.pct}%
                    </span>
                  </div>
                  <div
                    className="nb-progress-track"
                    style={{ border: '1.5px solid #111111', borderRadius: '4px' }}
                  >
                    <motion.div
                      className="nb-progress-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${mod.pct}%` }}
                      transition={{ delay: 0.6 + i * 0.1, duration: 0.6, ease: 'easeOut' }}
                      style={{ background: mod.color, borderRadius: '2px' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── RECENT ACTIVITY TABLE ─────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="nb-card overflow-hidden"
      >
        {/* Table header */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '2px solid #111111' }}>
          <h3 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '16px', color: '#111111', letterSpacing: '-0.01em' }}>
            RECENT ACTIVITY
          </h3>
          <span
            className="nb-pill"
            style={{ background: '#c8a2ff', color: '#111111' }}
          >
            {activityData.length} EVENTS
          </span>
        </div>

        {/* Column headers */}
        <div
          className="grid px-6 py-3"
          style={{
            gridTemplateColumns: '2fr 1.5fr 1.2fr 1fr',
            background: 'rgba(17,17,17,0.04)',
            borderBottom: '2px solid #111111',
          }}
        >
          {['Cipher Type', 'User', 'Timestamp', 'Status'].map(h => (
            <span
              key={h}
              style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#111111', opacity: 0.45, letterSpacing: '0.1em' }}
            >
              {h.toUpperCase()}
            </span>
          ))}
        </div>

        {/* Rows */}
        {activityData.map((row, i) => {
          const st = STATUS_STYLE[row.status];
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55 + i * 0.06 }}
              className="grid px-6 py-3.5 hover:bg-[rgba(255,61,129,0.04)] transition-colors"
              style={{
                gridTemplateColumns: '2fr 1.5fr 1.2fr 1fr',
                borderBottom: i < activityData.length - 1 ? '2px solid #111111' : 'none',
                alignItems: 'center',
              }}
            >
              <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '13px', color: '#111111' }}>
                {row.cipher}
              </span>
              <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 500, fontSize: '13px', color: '#111111', opacity: 0.7 }}>
                {row.user}
              </span>
              <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '12px', color: '#111111', opacity: 0.55 }}>
                {row.ts}
              </span>
              <span>
                <span
                  className="nb-pill"
                  style={{ background: st.bg, color: st.color, borderColor: st.border, fontSize: '10px' }}
                >
                  {row.status}
                </span>
              </span>
            </motion.div>
          );
        })}
      </motion.div>

      {/* ── MODULE GRID + SIDEBAR ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">

        {/* Module Grid */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h3 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '16px', color: '#111111', letterSpacing: '-0.01em' }}>
              ACTIVE MODULES
            </h3>
            <Link to="/lab">
              <span
                className="flex items-center gap-1 nb-btn-ghost"
                style={{ padding: '6px 14px', fontSize: '11px', height: '32px' }}
              >
                Open Lab <ArrowRight size={11} />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {modules.map((mod, i) => (
              <Link key={i} to={mod.path}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + i * 0.04 }}
                  onHoverStart={() => setHoveredModule(mod.name)}
                  onHoverEnd={() => setHoveredModule(null)}
                  className="nb-card-sm p-4 h-full flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center"
                        style={{ background: mod.color, border: '2px solid #111111' }}
                      >
                        <span style={{ color: mod.color === '#ffd23f' || mod.color === '#3ddc97' || mod.color === '#c8a2ff' ? '#111111' : '#fdf9f0' }}>
                          {mod.icon}
                        </span>
                      </div>
                      <span
                        className="nb-pill"
                        style={{
                          background: DIFF_COLORS[mod.diff],
                          color: DIFF_TEXT[mod.diff],
                          fontSize: '9px',
                        }}
                      >
                        {mod.diff}
                      </span>
                    </div>
                    <h4 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '13px', color: '#111111', marginBottom: '4px', lineHeight: 1.3 }}>
                      {mod.name}
                    </h4>
                    <p style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '11px', color: '#111111', opacity: 0.5, lineHeight: 1.5, fontWeight: 500 }}>
                      {mod.desc}
                    </p>
                  </div>
                  <div
                    className="flex items-center justify-between mt-4 pt-3"
                    style={{ borderTop: '1.5px solid #111111' }}
                  >
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#111111', opacity: 0.45 }}>
                      {mod.time}
                    </span>
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center"
                      style={{ background: '#111111' }}
                    >
                      <ArrowRight size={10} color="#fdf9f0" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">

          {/* Achievements */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.65 }}
            className="nb-card p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '14px', color: '#111111', letterSpacing: '-0.01em' }}>
                BADGES
              </h3>
              <span
                className="nb-pill"
                style={{ background: '#ffd23f', color: '#111111', fontSize: '10px' }}
              >
                {earnedCount}/{achievements.length}
              </span>
            </div>

            {/* Progress bar */}
            <div className="nb-progress-track mb-4">
              <motion.div
                className="nb-progress-fill"
                initial={{ width: 0 }}
                animate={{ width: `${(earnedCount / achievements.length) * 100}%` }}
                transition={{ duration: 0.8, delay: 0.7 }}
                style={{ background: '#ff3d81' }}
              />
            </div>

            <div className="space-y-2">
              {achievements.map((ach, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + i * 0.06 }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
                  style={{
                    border: `2px solid ${ach.earned ? '#3ddc97' : 'rgba(17,17,17,0.12)'}`,
                    background: ach.earned ? 'rgba(61,220,151,0.08)' : 'transparent',
                  }}
                >
                  <span className={`text-base ${ach.earned ? '' : 'grayscale opacity-30'}`}>{ach.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '11px', color: '#111111', opacity: ach.earned ? 1 : 0.4 }}>
                      {ach.label}
                    </div>
                    <div style={{ fontFamily: 'Space Mono, monospace', fontSize: '9px', color: '#111111', opacity: 0.35 }}>
                      {ach.desc}
                    </div>
                  </div>
                  {ach.earned
                    ? <CheckCircle2 size={12} color="#3ddc97" />
                    : <Circle size={12} color="rgba(17,17,17,0.2)" />
                  }
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Changelog */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.75 }}
            className="nb-card p-5"
          >
            <h3 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '14px', color: '#111111', marginBottom: '12px', letterSpacing: '-0.01em' }}>
              WHAT'S NEW
            </h3>
            <div className="space-y-2.5">
              {[
                { tag: 'NEW', text: "Shamir's Secret Sharing", color: '#c8a2ff' },
                { tag: 'NEW', text: 'Vigenère Cryptanalysis',  color: '#ff3d81' },
                { tag: 'UPD', text: 'Investigation Lab UI',    color: '#ffd23f' },

              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <span
                    className="nb-pill"
                    style={{ background: item.color, color: '#111111', fontSize: '9px', padding: '2px 8px', flexShrink: 0 }}
                  >
                    {item.tag}
                  </span>
                  <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '12px', fontWeight: 500, color: '#111111', opacity: 0.65 }}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* System Health */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.82 }}
            className="nb-card p-5"
          >
            <h3 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '14px', color: '#111111', marginBottom: '12px', letterSpacing: '-0.01em' }}>
              SYSTEM HEALTH
            </h3>
            <div className="space-y-2.5 mb-4">
              {[
                { label: 'Backend API',    status: 'Online', color: '#3ddc97' },
                { label: 'Cipher Engine',  status: 'Ready',  color: '#3ddc97' },
                { label: 'Investigation',  status: 'Ready',  color: '#3ddc97' },
              ].map(s => (
                <div key={s.label} className="flex justify-between items-center">
                  <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '12px', fontWeight: 500, color: '#111111', opacity: 0.65 }}>
                    {s.label}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: s.color }} />
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: s.color, fontWeight: 700 }}>
                      {s.status}
                    </span>
                  </span>
                </div>
              ))}
            </div>
            <Link to="/validate">
              <button
                className="nb-btn-ghost w-full justify-center"
                style={{ fontSize: '11px', height: '36px', letterSpacing: '0.04em' }}
              >
                RUN VALIDATION
              </button>
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
