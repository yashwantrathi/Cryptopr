import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, Terminal, Activity, Zap, Cpu, ChevronRight, Eye, Key, Globe } from 'lucide-react';

// ── Animated typing text ──────────────────────────────────────────────────────
const ROTATING_WORDS = ['Unbreakable', 'Encrypted', 'Secure', 'Classified', 'Protected'];

function TypingWord() {
  const [index, setIndex] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = ROTATING_WORDS[index];
    let timeout: ReturnType<typeof setTimeout>;

    if (!deleting && displayed.length < word.length) {
      timeout = setTimeout(() => setDisplayed(word.slice(0, displayed.length + 1)), 80);
    } else if (!deleting && displayed.length === word.length) {
      timeout = setTimeout(() => setDeleting(true), 1800);
    } else if (deleting && displayed.length > 0) {
      timeout = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 45);
    } else if (deleting && displayed.length === 0) {
      setDeleting(false);
      setIndex((i) => (i + 1) % ROTATING_WORDS.length);
    }
    return () => clearTimeout(timeout);
  }, [displayed, deleting, index]);

  return (
    <span className="relative inline-block">
      <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500">
        {displayed}
      </span>
      <span className="inline-block w-0.5 h-[0.9em] bg-cyan-400 ml-1 align-middle animate-pulse" />
    </span>
  );
}

// ── Floating hex badge ────────────────────────────────────────────────────────
function FloatingBadge({ text, x, y, delay, color }: { text: string; x: string; y: string; delay: number; color: string }) {
  return (
    <motion.div
      className="absolute font-mono text-[10px] font-bold px-2 py-1 rounded border hidden lg:block"
      style={{ left: x, top: y, borderColor: `${color}40`, background: `${color}10`, color }}
      animate={{ y: [0, -8, 0], opacity: [0.4, 0.8, 0.4] }}
      transition={{ duration: 4, delay, repeat: Infinity, ease: 'easeInOut' }}
    >
      {text}
    </motion.div>
  );
}

// ── Stats counter ─────────────────────────────────────────────────────────────
function StatCounter({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-2xl font-black font-mono" style={{ color }}>{value}</div>
      <div className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">{label}</div>
    </div>
  );
}

// ── Module preview card ───────────────────────────────────────────────────────
const PREVIEW_MODULES = [
  { icon: '🔑', label: 'Caesar Brute Force', diff: 'Easy', color: '#00f0ff' },
  { icon: '📊', label: 'Frequency Analysis', diff: 'Easy', color: '#00ff41' },
  { icon: '🔐', label: 'Weak RSA Exploit', diff: 'Hard', color: '#ef4444' },
  { icon: '🔗', label: "Shamir's Secret Sharing", diff: 'Research', color: '#a855f7' },
  { icon: '🕵️', label: 'DH MITM Attack', diff: 'Hard', color: '#00f0ff' },
  { icon: '🔬', label: 'Cipher Investigator', diff: 'Top', color: '#bc13fe' },
];

const LandingPage: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!mountRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    mountRef.current.appendChild(canvas);
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Particle network
    const PARTICLE_COUNT = 80;
    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2 + 1,
    }));

    let raf: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(0,240,255,${0.12 * (1 - dist / 140)})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
      // Draw particles
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,240,255,0.5)';
        ctx.fill();
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      });
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (mountRef.current && canvas.parentNode === mountRef.current) {
        mountRef.current.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#020209] overflow-hidden font-sans">
      {/* Particle canvas */}
      <div ref={mountRef} className="absolute inset-0 z-0 opacity-70" />

      {/* Gradient mesh */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-purple-600/8 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-blue-600/6 rounded-full blur-[90px]" />
      </div>

      {/* Floating hex badges */}
      <FloatingBadge text="0x4145 5300" x="8%" y="22%" delay={0} color="#00f0ff" />
      <FloatingBadge text="SHA-256" x="88%" y="18%" delay={1.2} color="#00ff41" />
      <FloatingBadge text="RSA-2048" x="6%" y="68%" delay={2.1} color="#ef4444" />
      <FloatingBadge text="XOR ⊕ 0xFF" x="85%" y="72%" delay={0.7} color="#bc13fe" />
      <FloatingBadge text="IoC=0.065" x="78%" y="42%" delay={1.8} color="#facc15" />

      {/* ── Navbar ── */}
      <nav className="relative z-20 flex justify-between items-center px-6 md:px-10 py-5">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
            <Shield className="w-4 h-4 text-cyan-400" />
          </div>
          <span className="text-xl font-black tracking-wider text-white">
            Cipher<span className="text-cyan-400">Forge</span>
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-4">
          <span className="hidden md:flex items-center gap-1.5 text-xs font-mono text-gray-500">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Backend Online
          </span>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-bold text-sm hover:bg-cyan-500/20 hover:border-cyan-500/60 transition-all duration-200">
            Enter Lab <ChevronRight size={14} />
          </button>
        </motion.div>
      </nav>

      {/* ── Hero ── */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[88vh] px-4 text-center">
        {/* Top label */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/3 mb-8">
          <Zap size={11} className="text-cyan-400" />
          <span className="text-xs font-mono text-gray-400">Interactive Cryptanalysis Platform</span>
          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400">v2.4</span>
        </motion.div>

        {/* Main heading */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7 }}
          className="text-5xl sm:text-7xl md:text-8xl font-black mb-4 tracking-tight leading-[1.05]">
          Break the{' '}
          <br className="sm:hidden" />
          <TypingWord />
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="text-base sm:text-lg md:text-xl text-gray-400 mb-10 max-w-xl mx-auto leading-relaxed">
          Hands-on cryptanalysis — perform real attacks on Caesar, RSA, DH, Vigenère & more. Watch ciphers break in real time.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <motion.button
            whileHover={{ scale: 1.04, boxShadow: '0 0 40px rgba(0,240,255,0.4)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/dashboard')}
            className="flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-base text-black"
            style={{ background: 'linear-gradient(135deg, #00f0ff 0%, #3b82f6 100%)', boxShadow: '0 0 25px rgba(0,240,255,0.3)' }}>
            <Zap className="w-5 h-5" /> Launch Playground
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/investigate')}
            className="flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-base border border-purple-500/40 text-purple-300 hover:bg-purple-500/10 transition-all">
            <Eye className="w-5 h-5" /> Investigate Cipher
          </motion.button>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
          className="flex items-center gap-8 sm:gap-14 justify-center px-6 py-4 rounded-2xl bg-white/3 border border-white/8">
          <StatCounter value="10+" label="Attack Modules" color="#00f0ff" />
          <div className="w-px h-8 bg-white/10" />
          <StatCounter value="5" label="Cipher Families" color="#bc13fe" />
          <div className="w-px h-8 bg-white/10" />
          <StatCounter value="100%" label="Offline / Local" color="#00ff41" />
          <div className="w-px h-8 bg-white/10 hidden sm:block" />
          <StatCounter value="Zero" label="Data Sent" color="#facc15" />
        </motion.div>
      </main>

      {/* ── Module Preview Strip ── */}
      <section className="relative z-10 pb-20 px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.6 }}
          className="text-center mb-10">
          <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-2">What's Inside</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">11 Cryptographic Modules</h2>
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 max-w-5xl mx-auto">
          {PREVIEW_MODULES.map((mod, i) => (
            <motion.div
              key={mod.label}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.07 }}
              whileHover={{ y: -4, borderColor: `${mod.color}60` }}
              onClick={() => navigate('/lab')}
              className="p-4 rounded-xl border border-white/6 bg-white/2 cursor-pointer transition-all group flex flex-col gap-3">
              <div className="text-2xl">{mod.icon}</div>
              <div className="text-[10px] font-bold text-gray-400 group-hover:text-white transition-colors leading-snug">{mod.label}</div>
              <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded self-start"
                style={{ color: mod.color, background: `${mod.color}15`, border: `1px solid ${mod.color}30` }}>
                {mod.diff}
              </span>
            </motion.div>
          ))}
        </div>

        <motion.div className="text-center mt-8"
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
          <button onClick={() => navigate('/lab')}
            className="text-sm font-mono text-gray-500 hover:text-cyan-400 transition-colors flex items-center gap-1 mx-auto">
            View all modules <ChevronRight size={13} />
          </button>
        </motion.div>
      </section>

      {/* ── Feature Cards ── */}
      <section className="relative z-10 pb-24 px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {[
            { icon: <Lock className="w-5 h-5" />, color: '#00f0ff', title: 'Real Attacks', desc: 'Not simulations — actual brute-force, MITM, and frequency analysis running live on your machine.' },
            { icon: <Activity className="w-5 h-5" />, color: '#bc13fe', title: 'Live Visualisations', desc: 'Step-by-step animations. Watch the RSA factorisation, key matrix recovery, and hash cracking happen byte-by-byte.' },
            { icon: <Globe className="w-5 h-5" />, color: '#00ff41', title: '100% Private', desc: 'Everything runs locally. No telemetry, no cloud, no data leaves your machine. Perfect for offline learning.' },
          ].map((f, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.15 }}
              whileHover={{ y: -3 }}
              className="p-6 rounded-2xl border border-white/6 bg-white/2 group">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors group-hover:scale-110"
                style={{ background: `${f.color}15`, color: f.color, border: `1px solid ${f.color}30` }}>
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-white/5 py-6 px-8 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-mono text-gray-600">
          <Shield size={12} className="text-cyan-500/50" />
          CipherForge · Educational Cryptanalysis Platform
        </div>
        <button onClick={() => navigate('/dashboard')}
          className="text-xs font-mono text-gray-600 hover:text-cyan-400 transition-colors flex items-center gap-1">
          Enter Lab <ChevronRight size={11} />
        </button>
      </footer>
    </div>
  );
};

export default LandingPage;
