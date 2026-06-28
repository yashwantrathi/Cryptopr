import { motion } from 'framer-motion';

interface ConfidenceBarProps {
  score: number; // 0–100
  label?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const getColor = (score: number) => {
  if (score >= 75) return { bar: 'from-cyber-green to-emerald-400', text: 'text-cyber-green', glow: 'rgba(0,255,65,0.4)' };
  if (score >= 40) return { bar: 'from-yellow-400 to-orange-400', text: 'text-yellow-400', glow: 'rgba(250,204,21,0.4)' };
  return { bar: 'from-red-500 to-rose-400', text: 'text-red-400', glow: 'rgba(239,68,68,0.4)' };
};

const getLabel = (score: number) => {
  if (score >= 85) return 'VERY HIGH';
  if (score >= 65) return 'HIGH';
  if (score >= 40) return 'MEDIUM';
  if (score >= 20) return 'LOW';
  return 'VERY LOW';
};

const sizeMap = {
  sm: { bar: 'h-1.5', text: 'text-xs', padding: 'py-2 px-3' },
  md: { bar: 'h-2', text: 'text-sm', padding: 'py-3 px-4' },
  lg: { bar: 'h-3', text: 'text-base', padding: 'py-4 px-5' },
};

const ConfidenceBar = ({ score, label = 'Confidence', showLabel = true, size = 'md' }: ConfidenceBarProps) => {
  const clampedScore = Math.max(0, Math.min(100, score));
  const colors = getColor(clampedScore);
  const sizing = sizeMap[size];

  return (
    <div className={`glass-card ${sizing.padding} flex flex-col gap-2`}>
      {showLabel && (
        <div className="flex justify-between items-center">
          <span className={`font-mono font-bold uppercase tracking-wider text-gray-400 ${sizing.text}`} style={{ fontSize: '0.7rem' }}>
            {label}
          </span>
          <div className="flex items-center gap-2">
            <span className={`font-mono font-bold ${sizing.text} ${colors.text}`}>
              {clampedScore.toFixed(1)}%
            </span>
            <span
              className={`badge-pill ${colors.text}`}
              style={{ background: `${colors.glow}25`, border: `1px solid ${colors.glow}` }}
            >
              {getLabel(clampedScore)}
            </span>
          </div>
        </div>
      )}
      <div className={`w-full bg-white/5 rounded-full ${sizing.bar} overflow-hidden`}>
        <motion.div
          className={`${sizing.bar} rounded-full bg-gradient-to-r ${colors.bar}`}
          initial={{ width: 0 }}
          animate={{ width: `${clampedScore}%` }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          style={{ boxShadow: `0 0 8px ${colors.glow}` }}
        />
      </div>
    </div>
  );
};

export default ConfidenceBar;
