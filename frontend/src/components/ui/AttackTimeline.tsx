import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, BarChart2, Zap, KeyRound, ShieldCheck } from 'lucide-react';

export type TimelineStage = 0 | 1 | 2 | 3 | 4;

export interface AttackTimelineConfig {
  stages?: [string, string, string, string, string]; // override default labels
  complexity?: string;
}

interface AttackTimelineProps {
  currentStage: TimelineStage;        // 0 = not started, 1-4 = active stage, 4 = done
  isRunning: boolean;
  config?: AttackTimelineConfig;
}

const DEFAULT_STAGES: [string, string, string, string, string] = [
  'Reconnaissance',
  'Analysis',
  'Execution',
  'Recovery',
  'Defense',
];

const STAGE_ICONS = [Search, BarChart2, Zap, KeyRound, ShieldCheck];
const STAGE_COLORS = ['#00f0ff', '#bc13fe', '#ef4444', '#00ff41', '#facc15'];

const AttackTimeline = ({ currentStage, isRunning, config }: AttackTimelineProps) => {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const labels = config?.stages ?? DEFAULT_STAGES;

  useEffect(() => {
    if (isRunning) {
      setElapsed(0);
      intervalRef.current = setInterval(() => setElapsed(s => s + 0.1), 100);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning]);

  const progress = currentStage === 0 ? 0 : Math.min(100, (currentStage / 4) * 100);

  return (
    <div className="glass-card p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">
          Attack Pipeline
        </span>
        <div className="flex items-center gap-3">
          {config?.complexity && (
            <span className="text-xs font-mono text-gray-500 bg-white/5 px-2 py-0.5 rounded border border-white/10">
              {config.complexity}
            </span>
          )}
          <span className="text-xs font-mono text-cyber-blue tabular-nums">
            {elapsed.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #00f0ff, #bc13fe, #ef4444)' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </div>

      {/* Stage pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {labels.map((label, idx) => {
          const Icon = STAGE_ICONS[idx];
          const color = STAGE_COLORS[idx];
          const isActive = currentStage === idx + 1;
          const isDone = currentStage > idx + 1;
          const isPending = currentStage <= idx;

          return (
            <motion.div
              key={label}
              animate={{
                opacity: isPending ? 0.3 : 1,
                scale: isActive ? 1.05 : 1,
              }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center gap-1.5 min-w-[64px]"
            >
              {/* Circle */}
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300 relative"
                style={{
                  borderColor: isPending ? 'rgba(255,255,255,0.08)' : color,
                  background: isDone ? `${color}30` : isActive ? `${color}18` : 'transparent',
                  boxShadow: isActive ? `0 0 14px ${color}60` : 'none',
                }}
              >
                <Icon size={14} style={{ color: isPending ? '#555' : color }} />
                {/* Active pulse ring */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      className="absolute inset-0 rounded-full border-2"
                      style={{ borderColor: color }}
                      initial={{ scale: 1, opacity: 0.8 }}
                      animate={{ scale: 1.6, opacity: 0 }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                  )}
                </AnimatePresence>
                {/* Done check */}
                {isDone && (
                  <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-cyber-green flex items-center justify-center">
                    <span className="text-black font-bold" style={{ fontSize: '7px' }}>✓</span>
                  </div>
                )}
              </div>

              {/* Label */}
              <span
                className="text-[9px] font-mono font-bold uppercase text-center leading-tight"
                style={{ color: isPending ? '#444' : isActive ? color : '#666' }}
              >
                {label}
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* Active stage callout */}
      <AnimatePresence mode="wait">
        {isRunning && currentStage > 0 && (
          <motion.div
            key={currentStage}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 text-xs font-mono"
            style={{ color: STAGE_COLORS[currentStage - 1] }}
          >
            <motion.div
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: STAGE_COLORS[currentStage - 1] }}
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 0.7, repeat: Infinity }}
            />
            Stage {currentStage}/4 · {labels[currentStage - 1]}...
          </motion.div>
        )}
        {!isRunning && currentStage === 0 && (
          <div className="text-xs font-mono text-gray-600">
            Launch an attack to begin pipeline
          </div>
        )}
        {!isRunning && currentStage >= 4 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 text-xs font-mono text-cyber-green"
          >
            <ShieldCheck size={12} />
            Pipeline complete · {elapsed.toFixed(1)}s total
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AttackTimeline;
