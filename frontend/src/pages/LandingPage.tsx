import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, Activity, Zap, ChevronRight, Eye, Globe } from 'lucide-react';

// ── Animated typing word ──────────────────────────────────────
const WORDS = ['Unbreakable', 'Encrypted', 'Classified', 'Protected', 'Secure'];

function TypingWord() {
  const [index, setIndex] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = WORDS[index];
    let t: ReturnType<typeof setTimeout>;
    if (!deleting && displayed.length < word.length)
      t = setTimeout(() => setDisplayed(word.slice(0, displayed.length + 1)), 80);
    else if (!deleting && displayed.length === word.length)
      t = setTimeout(() => setDeleting(true), 1800);
    else if (deleting && displayed.length > 0)
      t = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 45);
    else { setDeleting(false); setIndex(i => (i + 1) % WORDS.length); }
    return () => clearTimeout(t);
  }, [displayed, deleting, index]);

  return (
    <span className="relative inline-block">
      <span style={{ color: '#ff3d81' }}>{displayed}</span>
      <span
        className="inline-block w-[3px] align-middle animate-pulse"
        style={{ background: '#ff3d81', height: '0.85em', marginLeft: '4px', borderRadius: '2px' }}
      />
    </span>
  );
}

// ── Floating badges ───────────────────────────────────────────
function FloatingBadge({ text, x, y, delay, color }: { text: string; x: string; y: string; delay: number; color: string }) {
  return (
    <motion.div
      className="absolute font-mono text-[10px] font-bold px-2.5 py-1 hidden lg:block"
      style={{
        left: x, top: y,
        background: color,
        color: ['#ffd23f', '#3ddc97', '#c8a2ff'].includes(color) ? '#111111' : '#fdf9f0',
        border: '2px solid #111111',
        borderRadius: '6px',
        boxShadow: '3px 3px 0px 0px #111111',
      }}
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 4, delay, repeat: Infinity, ease: 'easeInOut' }}
    >
      {text}
    </motion.div>
  );
}

// ── Stats ─────────────────────────────────────────────────────
function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '24px', color }}>{value}</div>
      <div style={{ fontFamily: 'Space Mono, monospace', fontSize: '9px', color: '#111111', opacity: 0.45, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{label}</div>
    </div>
  );
}

// ── Module preview cards ──────────────────────────────────────
const MODULES = [
  { id: 'caesar',         icon: '🔑', label: 'Caesar Brute Force',      diff: 'Easy',     color: '#3ddc97' },
  { id: 'frequency',      icon: '📊', label: 'Frequency Analysis',       diff: 'Easy',     color: '#3ddc97' },
  { id: 'rsa',            icon: '🔐', label: 'Weak RSA Exploit',         diff: 'Hard',     color: '#ff6b5e' },
  { id: 'secret-sharing', icon: '🔗', label: "Shamir's Secret Sharing",  diff: 'Research', color: '#c8a2ff' },
  { id: 'dh',             icon: '🕵️', label: 'DH MITM Attack',           diff: 'Hard',     color: '#ff6b5e' },
  { id: 'investigate',    icon: '🔬', label: 'Cipher Investigator',      diff: 'Top',      color: '#ff3d81' },
];

const DIFF_BG: Record<string, string> = {
  Easy: '#3ddc97', Hard: '#ff6b5e', Research: '#c8a2ff', Top: '#ff3d81',
};

// ── Grid background canvas ────────────────────────────────────
function GridCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const SIZE = 48;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(17,17,17,0.07)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += SIZE) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += SIZE) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }
    };
    draw();
    window.addEventListener('resize', draw);
    return () => { window.removeEventListener('resize', resize); window.removeEventListener('resize', draw); };
  }, []);
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />;
}

// ── Main LandingPage ──────────────────────────────────────────
const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div
      className="relative min-h-screen overflow-hidden"
      style={{
        background: '#fdf9f0',
        fontFamily: 'Space Grotesk, sans-serif',
        color: '#111111',
      }}
    >
      <GridCanvas />

      {/* Floating badges */}
      <FloatingBadge text="0x4145 5300" x="7%"  y="22%" delay={0}   color="#c8a2ff" />
      <FloatingBadge text="RSA-2048"   x="6%"  y="68%" delay={2.1} color="#ff6b5e" />
      <FloatingBadge text="XOR ⊕ 0xFF" x="84%" y="72%" delay={0.7} color="#ff3d81" />
      <FloatingBadge text="IoC=0.065"  x="77%" y="42%" delay={1.8} color="#ffd23f" />

      {/* ── Navbar ──────────────────────────────────────────── */}
      <nav
        className="relative z-20 flex justify-between items-center px-8 py-0"
        style={{ height: '68px', borderBottom: '2px solid #111111', background: '#fdf9f0' }}
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: '#ff3d81', border: '2px solid #111111', boxShadow: '3px 3px 0px 0px #111111' }}
          >
            <Zap size={18} color="#fdf9f0" />
          </div>
          <span style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '20px', color: '#111111', letterSpacing: '-0.01em' }}>
            CRYPTOBREAK
          </span>
        </motion.div>

        {/* Right nav */}
        <motion.div
          initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5" style={{ border: '2px solid #111111', borderRadius: '9999px', background: '#3ddc97' }}>
            <span className="w-2 h-2 rounded-full" style={{ background: '#111111' }} />
            <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', fontWeight: 700, color: '#111111' }}>Backend Online</span>
          </div>

          <button
            onClick={() => { window.scrollTo(0, 0); navigate('/lab'); }}
            className="flex items-center gap-2 font-bold"
            style={{
              fontFamily: 'Space Grotesk, sans-serif', fontSize: '13px',
              padding: '8px 18px', borderRadius: '8px',
              border: '2px solid #111111', background: '#111111', color: '#fdf9f0',
              boxShadow: '4px 4px 0px 0px #ff3d81',
              cursor: 'pointer', transition: 'transform 0.12s, box-shadow 0.12s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translate(-2px,-2px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '6px 6px 0px 0px #ff3d81'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '4px 4px 0px 0px #ff3d81'; }}
          >
            Enter Lab <ChevronRight size={14} />
          </button>
        </motion.div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────── */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[86vh] px-4 text-center">

        {/* Top badge */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="flex items-center gap-2 mb-8"
          style={{
            padding: '6px 16px', borderRadius: '9999px',
            border: '2px solid #111111', background: '#ffd23f',
            boxShadow: '3px 3px 0px 0px #111111',
          }}
        >
          <Zap size={11} color="#111111" />
          <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '11px', fontWeight: 700, color: '#111111' }}>
            Interactive Cryptanalysis Platform
          </span>
          <span
            style={{
              fontFamily: 'Space Mono, monospace', fontSize: '9px', fontWeight: 700,
              padding: '1px 6px', borderRadius: '4px', background: '#111111', color: '#ffd23f',
            }}
          >
            v2.4
          </span>
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }}
          style={{
            fontFamily: 'Archivo Black, sans-serif',
            fontSize: 'clamp(48px, 9vw, 96px)',
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
            color: '#111111',
            marginBottom: '20px',
            textTransform: 'uppercase',
          }}
        >
          Break the{' '}<br className="sm:hidden" />
          <TypingWord />
        </motion.h1>

        {/* Subtext */}
        <motion.p
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '18px', color: '#111111', opacity: 0.55, maxWidth: '520px', lineHeight: 1.6, marginBottom: '40px' }}
        >
          Hands-on cryptanalysis — perform real attacks on Caesar, RSA, DH, Vigenère & more. Watch ciphers break in real time.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
          className="flex flex-col sm:flex-row gap-4 justify-center mb-16"
        >
          <motion.button
            whileHover={{ x: -3, y: -3, boxShadow: '9px 9px 0px 0px #111111' }}
            whileTap={{ x: 2, y: 2, boxShadow: '0px 0px 0px 0px #111111' }}
            onClick={() => { window.scrollTo(0, 0); navigate('/lab'); }}
            className="flex items-center justify-center gap-2.5"
            style={{
              fontFamily: 'Archivo Black, sans-serif', fontSize: '15px', letterSpacing: '0.02em',
              padding: '14px 32px', borderRadius: '10px',
              border: '2px solid #111111', background: '#ff3d81', color: '#fdf9f0',
              boxShadow: '6px 6px 0px 0px #111111', cursor: 'pointer',
            }}
          >
            <Zap size={18} /> LAUNCH PLAYGROUND
          </motion.button>

          <motion.button
            whileHover={{ x: -3, y: -3, boxShadow: '9px 9px 0px 0px #111111' }}
            whileTap={{ x: 2, y: 2, boxShadow: '0px 0px 0px 0px #111111' }}
            onClick={() => { window.scrollTo(0, 0); navigate('/investigate'); }}
            className="flex items-center justify-center gap-2.5"
            style={{
              fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '15px',
              padding: '14px 32px', borderRadius: '10px',
              border: '2px solid #111111', background: '#fdf9f0', color: '#111111',
              boxShadow: '6px 6px 0px 0px #111111', cursor: 'pointer',
            }}
          >
            <Eye size={18} /> Investigate Cipher
          </motion.button>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
          className="flex items-center gap-10 sm:gap-16 justify-center px-8 py-5"
          style={{ border: '2px solid #111111', borderRadius: '16px', boxShadow: '5px 5px 0px 0px #111111', background: '#ffffff' }}
        >
          <Stat value="11+"  label="Attack Modules"  color="#ff3d81" />
          <div style={{ width: '2px', height: '40px', background: '#111111', opacity: 0.12 }} />
          <Stat value="5"    label="Cipher Families"  color="#c8a2ff" />
          <div style={{ width: '2px', height: '40px', background: '#111111', opacity: 0.12 }} />
          <Stat value="100%" label="Offline / Local"  color="#3ddc97" />
          <div className="hidden sm:block" style={{ width: '2px', height: '40px', background: '#111111', opacity: 0.12 }} />
          <Stat value="Zero" label="Data Sent"        color="#ffd23f" className="hidden sm:flex" />
        </motion.div>
      </main>

      {/* ── Module Preview Strip ─────────────────────────────── */}
      <section className="relative z-10 pb-20 px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#111111', opacity: 0.35, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: '8px' }}>
            What's Inside
          </div>
          <h2 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '28px', color: '#111111', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>
            11 Cryptographic Modules
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 max-w-5xl mx-auto">
          {MODULES.map((mod, i) => (
            <motion.div
              key={mod.label}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              whileHover={{ y: -4, boxShadow: '8px 8px 0px 0px #111111' }}
              onClick={() => {
                window.scrollTo(0, 0);
                if (mod.id === 'investigate') {
                  navigate('/investigate');
                } else {
                  navigate(`/lab?tab=${mod.id}`);
                }
              }}
              className="p-4 cursor-pointer flex flex-col gap-3"
              style={{
                border: '2px solid #111111', borderRadius: '14px',
                boxShadow: '4px 4px 0px 0px #111111', background: '#ffffff',
                transition: 'box-shadow 0.15s ease, transform 0.15s ease',
              }}
            >
              <div style={{ fontSize: '24px' }}>{mod.icon}</div>
              <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: '11px', color: '#111111', lineHeight: 1.3 }}>
                {mod.label}
              </div>
              <span
                style={{
                  fontFamily: 'Space Mono, monospace', fontSize: '8px', fontWeight: 700,
                  padding: '2px 8px', borderRadius: '9999px',
                  background: DIFF_BG[mod.diff], color: ['#3ddc97', '#c8a2ff', '#ffd23f'].includes(DIFF_BG[mod.diff]) ? '#111111' : '#fdf9f0',
                  border: '1.5px solid #111111', alignSelf: 'flex-start',
                }}
              >
                {mod.diff}
              </span>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="text-center mt-8"
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
        >
          <button
            onClick={() => { window.scrollTo(0, 0); navigate('/lab'); }}
            className="flex items-center gap-1 mx-auto"
            style={{ fontFamily: 'Space Mono, monospace', fontSize: '12px', color: '#111111', opacity: 0.5, cursor: 'pointer', background: 'none', border: 'none' }}
          >
            View all modules <ChevronRight size={13} />
          </button>
        </motion.div>
      </section>

      {/* ── Feature Cards ───────────────────────────────────── */}
      <section className="relative z-10 pb-24 px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {[
            { icon: <Lock size={20} />, color: '#ff3d81', bg: '#ff3d81', title: 'REAL ATTACKS', desc: 'Not simulations — actual brute-force, MITM, and frequency analysis running live on your machine.' },
            { icon: <Activity size={20} />, color: '#c8a2ff', bg: '#c8a2ff', title: 'LIVE VISUALS', desc: 'Step-by-step animations. Watch RSA factorisation, key matrix recovery, and hash cracking happen byte-by-byte.' },
            { icon: <Globe size={20} />, color: '#3ddc97', bg: '#3ddc97', title: '100% PRIVATE', desc: 'Everything runs locally. No telemetry, no cloud, no data leaves your machine. Perfect for offline learning.' },
          ].map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.12 }}
              whileHover={{ y: -4, boxShadow: '9px 9px 0px 0px #111111' }}
              className="p-6 flex flex-col gap-4"
              style={{
                border: '2px solid #111111', borderRadius: '18px',
                boxShadow: '6px 6px 0px 0px #111111', background: '#ffffff',
              }}
            >
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: f.bg, border: '2px solid #111111', color: ['#3ddc97', '#c8a2ff', '#ffd23f'].includes(f.bg) ? '#111111' : '#fdf9f0' }}
              >
                {f.icon}
              </div>
              <h3 style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: '16px', color: '#111111', letterSpacing: '-0.01em' }}>{f.title}</h3>
              <p style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '14px', color: '#111111', opacity: 0.55, lineHeight: 1.6 }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer
        className="relative z-10 py-5 px-8 flex items-center justify-between"
        style={{ borderTop: '2px solid #111111', background: '#fdf9f0' }}
      >
        <div className="flex items-center gap-2" style={{ fontFamily: 'Space Mono, monospace', fontSize: '11px', color: '#111111', opacity: 0.4 }}>
          <Shield size={12} />
          CRYPTOBREAK · Educational Cryptanalysis Platform
        </div>
        <button
          onClick={() => { window.scrollTo(0, 0); navigate('/lab'); }}
          className="flex items-center gap-1"
          style={{ fontFamily: 'Space Mono, monospace', fontSize: '11px', color: '#111111', opacity: 0.5, background: 'none', border: 'none', cursor: 'pointer' }}
        >
          Enter Lab <ChevronRight size={11} />
        </button>
      </footer>
    </div>
  );
};

export default LandingPage;
