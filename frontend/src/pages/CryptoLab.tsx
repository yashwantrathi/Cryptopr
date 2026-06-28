import { useState, useCallback, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ListRestart, Activity, Key, Cpu, ShieldAlert,
  Hash, ArrowRightLeft, Layers, ChevronLeft, ChevronRight,
  Terminal, Wifi, PanelRight, Share2, ShieldCheck, Image as ImageIcon
} from 'lucide-react';
import AICyberAnalyst from '../components/ui/AICyberAnalyst';
import SecurityScoreWidget from '../components/ui/SecurityScoreWidget';
import AttackTimeline, { type TimelineStage } from '../components/ui/AttackTimeline';

// Lazy-load all modules — zero performance cost until tab is opened
const CaesarModule    = lazy(() => import('./modules/CaesarModule'));
const FrequencyModule = lazy(() => import('./modules/FrequencyModule'));
const PlayfairModule  = lazy(() => import('./modules/PlayfairModule'));
const RSAModule       = lazy(() => import('./modules/RSAModule'));
const HashModule      = lazy(() => import('./modules/HashModule'));
const DHModule        = lazy(() => import('./modules/DHModule'));
const VigenereModule  = lazy(() => import('./modules/VigenereModule'));
const SteganographyModule = lazy(() => import('./modules/SteganographyModule'));
const SecretSharingModule = lazy(() => import('./modules/SecretSharingModule'));
const PasswordModule  = lazy(() => import('./modules/PasswordModule'));


interface LabModule {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  color: string;
  difficulty: string;
  component: React.LazyExoticComponent<any>;
  timelineStages?: [string, string, string, string, string];
  complexity?: string;
}

const MODULES: LabModule[] = [
  {
    id: 'caesar',
    label: 'Caesar Brute Force',
    shortLabel: 'Caesar',
    icon: <ListRestart size={15} />,
    color: '#00f0ff',
    difficulty: 'Easy',
    component: CaesarModule,
    timelineStages: ['Collect Ciphertext', 'Try All Shifts', 'Score Candidates', 'Recover Plaintext', 'Harden'],
    complexity: 'O(26n)',
  },
  {
    id: 'frequency',
    label: 'Frequency Analysis',
    shortLabel: 'Frequency',
    icon: <Activity size={15} />,
    color: '#00ff41',
    difficulty: 'Easy',
    component: FrequencyModule,
    timelineStages: ['Collect Ciphertext', 'Build Histogram', 'Map to English', 'Reconstruct Text', 'Harden'],
    complexity: 'O(n)',
  },
  {
    id: 'playfair',
    label: 'Playfair Cipher',
    shortLabel: 'Playfair',
    icon: <Key size={15} />,
    color: '#bc13fe',
    difficulty: 'Medium',
    component: PlayfairModule,
    timelineStages: ['Text -> Digraphs', 'Build 5x5 Square', 'Apply Rules', 'Decrypt', 'Known-Plaintext Attack'],
    complexity: 'O(n²)',
  },
  {
    id: 'rsa',
    label: 'Weak RSA Exploit',
    shortLabel: 'RSA',
    icon: <ShieldAlert size={15} />,
    color: '#ef4444',
    difficulty: 'Hard',
    component: RSAModule,
    timelineStages: ['Generate Keypair', 'Extract n', 'Factor n→p,q', 'Compute d', 'Harden'],
    complexity: 'O(√n)',
  },
  {
    id: 'hash',
    label: 'Hash Dictionary Attack',
    shortLabel: 'Hash',
    icon: <Hash size={15} />,
    color: '#facc15',
    difficulty: 'Easy',
    component: HashModule,
    timelineStages: ['Collect Hash', 'Load Dictionary', 'Hash Candidates', 'Match Found', 'Harden'],
    complexity: 'O(|dict|)',
  },
  {
    id: 'dh',
    label: 'DH MITM Attack',
    shortLabel: 'DH MITM',
    icon: <ArrowRightLeft size={15} />,
    color: '#00f0ff',
    difficulty: 'Hard',
    component: DHModule,
    timelineStages: ['Intercept Session', 'Forge Keys A/B', 'Relay Traffic', 'Decrypt Comms', 'Harden'],
    complexity: 'O(log n)',
  },
  {
    id: 'vigenere',
    label: 'Vigenère Cryptanalysis',
    shortLabel: 'Vigenère',
    icon: <Activity size={15} />,
    color: '#facc15',
    difficulty: 'Medium',
    component: VigenereModule,
    timelineStages: ['Kasiski Exam', 'Compute IoC', 'Estimate Length', 'Column Break', 'Recover Plaintext'],
    complexity: 'O(n²)',
  },
  {
    id: 'steganography',
    label: 'Image Steganography (LSB)',
    shortLabel: 'Stego',
    icon: <ImageIcon size={15} />,
    color: '#ec4899', // pink-500
    difficulty: 'Practical',
    component: SteganographyModule,
    timelineStages: ['Load Image RGB', 'Convert Text to Binary', 'Alter LSBs', 'Save Lossless PNG', 'Extract/Decode'],
    complexity: 'O(W×H)',
  },
  {
    id: 'secret-sharing',
    label: "Shamir's Secret Sharing",
    shortLabel: 'Shamir',
    icon: <Share2 size={15} />,
    color: '#a855f7',
    difficulty: 'Research',
    component: SecretSharingModule,
    timelineStages: ['Choose Polynomial', 'Evaluate at n Points', 'Distribute Shares', 'Lagrange Interpolate', 'Reconstruct'],
    complexity: 'O(k²)',
  },
  {
    id: 'password',
    label: 'Password Strength Analyzer',
    shortLabel: 'Password',
    icon: <ShieldCheck size={15} />,
    color: '#00ff41',
    difficulty: 'Practical',
    component: PasswordModule,
    timelineStages: ['Compute Pool', 'Shannon Entropy', 'Pattern Scan', 'Crack Estimation', 'Harden'],
    complexity: 'O(n)',
  },
];

const DIFF_COLORS: Record<string, string> = {
  Easy: '#00ff41', Medium: '#facc15', Hard: '#ef4444', Info: '#00f0ff', Research: '#a855f7', Practical: '#00ff41',
};

// Simple fallback spinner for lazy load
const ModuleLoader = ({ color }: { color: string }) => (
  <div className="flex-1 flex items-center justify-center min-h-[300px]">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
      className="w-10 h-10 rounded-full border-2 border-t-transparent"
      style={{ borderColor: `${color}60`, borderTopColor: 'transparent' }}
    />
  </div>
);

// ─────────────────────────────────────────────
// Timeline stage context — modules call this to advance the pipeline
// ─────────────────────────────────────────────
// NOTE: We wire this through a lightweight context so modules don't need changing.
// The CryptoLab listens and updates the sidebar timeline automatically.

const CryptoLab = () => {
  const [activeId, setActiveId] = useState('caesar');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [timelineStage, setTimelineStage] = useState<TimelineStage>(0);
  const [timelineRunning, setTimelineRunning] = useState(false);

  const activeModule = MODULES.find(m => m.id === activeId)!;

  // Switch tab — reset timeline
  const switchModule = useCallback((id: string) => {
    setActiveId(id);
    setTimelineStage(0);
    setTimelineRunning(false);
  }, []);

  // Keyboard: ← → to switch tabs
  // (Could attach, keeping it simple)

  return (
    <div className="flex flex-col h-full" style={{ minHeight: 0 }}>
      {/* ── Lab Command Header ── */}
      <div className="shrink-0 border-b border-white/5 bg-black/30 backdrop-blur-sm">
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `${activeModule.color}20`, boxShadow: `0 0 16px ${activeModule.color}40` }}
              >
                <div style={{ color: activeModule.color }}>{activeModule.icon}</div>
              </div>
              <motion.div
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-cyber-dark bg-cyber-green"
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-none mb-0.5 flex items-center gap-2">
                <Terminal size={12} className="text-gray-500" />
                {activeModule.label}
              </h2>
              <div className="flex items-center gap-2">
                <span
                  className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border"
                  style={{
                    color: DIFF_COLORS[activeModule.difficulty],
                    borderColor: `${DIFF_COLORS[activeModule.difficulty]}40`,
                    background: `${DIFF_COLORS[activeModule.difficulty]}10`,
                  }}
                >
                  {activeModule.difficulty}
                </span>
                {activeModule.complexity && (
                  <span className="text-[9px] font-mono text-gray-500">{activeModule.complexity}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Session status */}
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-gray-500">
              <Wifi size={10} className="text-cyber-green" />
              <span className="text-cyber-green font-bold">BACKEND ONLINE</span>
            </div>

            {/* Sidebar toggle */}
            <button
              onClick={() => setSidebarOpen(s => !s)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 text-gray-400 hover:text-white hover:border-white/20 transition-all text-xs font-mono"
            >
              <PanelRight size={13} />
              <span className="hidden md:inline">{sidebarOpen ? 'Hide' : 'Show'} Analyst</span>
            </button>
          </div>
        </div>

        {/* ── Module Tab Strip ── */}
        <div className="px-3 pb-0 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {MODULES.map((mod) => {
              const isActive = mod.id === activeId;
              return (
                <button
                  key={mod.id}
                  onClick={() => switchModule(mod.id)}
                  className="relative flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-bold transition-all rounded-t-lg border-t border-l border-r border-transparent whitespace-nowrap"
                  style={{
                    color: isActive ? mod.color : '#666',
                    background: isActive ? `${mod.color}12` : 'transparent',
                    borderColor: isActive ? `${mod.color}30` : 'transparent',
                  }}
                >
                  <span style={{ color: isActive ? mod.color : '#555' }}>{mod.icon}</span>
                  {mod.shortLabel}
                  {isActive && (
                    <motion.div
                      layoutId="activeTabUnderline"
                      className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t"
                      style={{ background: mod.color }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Main Content Area ── */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Module content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <Suspense fallback={<ModuleLoader color={activeModule.color} />}>
                <activeModule.component />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Right Analyst Panel ── */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 288, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="shrink-0 overflow-hidden border-l border-white/5 bg-black/20"
            >
              <div className="w-72 p-4 space-y-4 overflow-y-auto h-full">
                {/* Collapse button (mobile) */}
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-mono text-gray-600 hover:text-gray-400 transition-colors"
                >
                  <ChevronRight size={12} /> Collapse
                </button>

                <SecurityScoreWidget moduleId={activeId} />
                <AICyberAnalyst moduleId={activeId} />
                <AttackTimeline
                  currentStage={timelineStage}
                  isRunning={timelineRunning}
                  config={{
                    stages: activeModule.timelineStages,
                    complexity: activeModule.complexity,
                  }}
                />

                {/* Demo: manual timeline advancement for showcase */}
                <div className="glass-card p-3">
                  <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest mb-2">Simulate Pipeline</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setTimelineStage(0);
                        setTimelineRunning(false);
                      }}
                      className="flex-1 py-1.5 text-[10px] font-mono rounded-lg border border-white/10 text-gray-500 hover:text-white transition-all"
                    >
                      Reset
                    </button>
                    <button
                      onClick={() => {
                        if (timelineStage === 0) {
                          setTimelineRunning(true);
                          setTimelineStage(1);
                        } else if (timelineStage < 4) {
                          setTimelineStage(s => (s + 1) as TimelineStage);
                        } else {
                          setTimelineRunning(false);
                        }
                      }}
                      className="flex-1 py-1.5 text-[10px] font-mono rounded-lg border font-bold transition-all"
                      style={{
                        borderColor: `${activeModule.color}40`,
                        color: activeModule.color,
                        background: `${activeModule.color}10`,
                      }}
                    >
                      {timelineStage === 0 ? 'Start' : timelineStage < 4 ? 'Next Stage' : 'Complete'}
                    </button>
                  </div>
                </div>

                {/* Module quick-nav (compact) */}
                <div className="glass-card p-3">
                  <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest mb-2">Quick Switch</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {MODULES.map(m => (
                      <button
                        key={m.id}
                        onClick={() => switchModule(m.id)}
                        className="flex items-center gap-1.5 p-2 rounded-lg border transition-all text-left"
                        style={{
                          borderColor: activeId === m.id ? `${m.color}50` : 'rgba(255,255,255,0.05)',
                          background: activeId === m.id ? `${m.color}10` : 'transparent',
                          color: activeId === m.id ? m.color : '#666',
                        }}
                      >
                        <span style={{ color: activeId === m.id ? m.color : '#444' }}>{m.icon}</span>
                        <span className="text-[9px] font-mono font-bold truncate">{m.shortLabel}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Collapsed panel — show expand button */}
        {!sidebarOpen && (
          <div className="shrink-0 flex flex-col items-center pt-6 px-2 border-l border-white/5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center gap-1.5 text-gray-600 hover:text-gray-400 transition-colors"
            >
              <ChevronLeft size={14} />
              <span
                className="text-[9px] font-mono uppercase tracking-wider"
                style={{ writingMode: 'vertical-rl' }}
              >
                Analyst
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CryptoLab;
