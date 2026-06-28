import { motion } from 'framer-motion';
import { Shield, Clock, Zap, AlertTriangle } from 'lucide-react';

interface SecurityProfile {
  score: number;         // 0–100 (higher = more secure)
  label: string;
  breakTime: string;
  threatLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECURE';
  modernRelevance: string;
  algorithm: string;
  color: string;
}

const SECURITY_DB: Record<string, SecurityProfile> = {
  caesar: {
    algorithm: 'Caesar Cipher',
    score: 0,
    label: 'No Security',
    breakTime: '< 1ms',
    threatLevel: 'CRITICAL',
    modernRelevance: 'Educational only — never use',
    color: '#ef4444',
  },
  frequency: {
    algorithm: 'Monoalphabetic Sub.',
    score: 5,
    label: 'Trivially Broken',
    breakTime: '< 100ms',
    threatLevel: 'CRITICAL',
    modernRelevance: 'Historical — broken by frequency analysis',
    color: '#f97316',
  },
  vigenere: {
    algorithm: 'Vigenère Cipher',
    score: 15,
    label: 'Broken',
    breakTime: '< 1s',
    threatLevel: 'CRITICAL',
    modernRelevance: 'Historical — broken by Kasiski/IoC',
    color: '#f97316',
  },
  playfair: {
    algorithm: 'Playfair Cipher',
    score: 30,
    label: 'Very Weak',
    breakTime: '~ Hours',
    threatLevel: 'HIGH',
    modernRelevance: 'Historical — vulnerable to known-plaintext',
    color: '#facc15',
  },
  hill: {
    algorithm: 'Hill Cipher',
    score: 28,
    label: 'Very Weak',
    breakTime: '~ Minutes',
    threatLevel: 'HIGH',
    modernRelevance: 'Historical — broken by linear algebra',
    color: '#facc15',
  },
  rsa: {
    algorithm: 'RSA (weak key)',
    score: 2,
    label: 'Critically Weak',
    breakTime: '< 1s (32-bit)',
    threatLevel: 'CRITICAL',
    modernRelevance: 'RSA-2048+ is safe; small keys are trivial',
    color: '#ef4444',
  },
  hash: {
    algorithm: 'MD5 / SHA1',
    score: 10,
    label: 'Broken',
    breakTime: 'Dictionary: <1s',
    threatLevel: 'CRITICAL',
    modernRelevance: 'Use bcrypt / Argon2 for passwords',
    color: '#ef4444',
  },
  dh: {
    algorithm: 'DH Key Exchange',
    score: 45,
    label: 'Moderate',
    breakTime: 'MITM if no auth',
    threatLevel: 'MEDIUM',
    modernRelevance: 'Safe with auth; use ECDH in practice',
    color: '#a3e635',
  },
  comparison: {
    algorithm: 'AES-256-GCM',
    score: 98,
    label: 'Military Grade',
    breakTime: 'Theoretically secure',
    threatLevel: 'SECURE',
    modernRelevance: 'NIST standard — use for all symmetric encryption',
    color: '#00ff41',
  },
};

const THREAT_CONFIG = {
  CRITICAL: { label: 'CRITICAL', bg: 'bg-red-500/10', border: 'border-red-500/40', text: 'text-red-400', icon: <AlertTriangle size={12} /> },
  HIGH:     { label: 'HIGH',     bg: 'bg-orange-500/10', border: 'border-orange-500/40', text: 'text-orange-400', icon: <AlertTriangle size={12} /> },
  MEDIUM:   { label: 'MEDIUM',   bg: 'bg-yellow-500/10', border: 'border-yellow-500/40', text: 'text-yellow-400', icon: <Shield size={12} /> },
  LOW:      { label: 'LOW',      bg: 'bg-lime-500/10', border: 'border-lime-500/40', text: 'text-lime-400', icon: <Shield size={12} /> },
  SECURE:   { label: 'SECURE',   bg: 'bg-cyber-green/10', border: 'border-cyber-green/40', text: 'text-cyber-green', icon: <Shield size={12} /> },
};

interface SecurityScoreWidgetProps {
  moduleId: string;
}

const SecurityScoreWidget = ({ moduleId }: SecurityScoreWidgetProps) => {
  const profile = SECURITY_DB[moduleId] ?? {
    algorithm: 'Unknown',
    score: 50,
    label: 'Unknown',
    breakTime: 'N/A',
    threatLevel: 'MEDIUM' as const,
    modernRelevance: 'N/A',
    color: '#00f0ff',
  };

  const threat = THREAT_CONFIG[profile.threatLevel];
  const arcRadius = 28;
  const circumference = 2 * Math.PI * arcRadius;
  const dashOffset = circumference - (profile.score / 100) * circumference;

  return (
    <div className="glass-card p-4 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">
          Security Score
        </span>
        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border flex items-center gap-1 ${threat.bg} ${threat.border} ${threat.text}`}>
          {threat.icon} {threat.label}
        </span>
      </div>

      {/* Score ring + breakdown */}
      <div className="flex items-center gap-4">
        {/* SVG arc */}
        <div className="relative shrink-0 w-16 h-16">
          <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
            <circle cx="36" cy="36" r={arcRadius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
            <motion.circle
              cx="36" cy="36" r={arcRadius}
              fill="none"
              stroke={profile.color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              style={{ filter: `drop-shadow(0 0 4px ${profile.color})` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold font-mono" style={{ color: profile.color }}>{profile.score}</span>
            <span className="text-[8px] text-gray-600 font-mono">/100</span>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="text-xs font-bold text-white truncate">{profile.algorithm}</div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-500">
            <Clock size={9} />
            <span className="text-yellow-400 font-bold">{profile.breakTime}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-500">
            <Zap size={9} />
            <span className={threat.text + ' font-bold'}>{profile.label}</span>
          </div>
        </div>
      </div>

      {/* Modern relevance */}
      <div className="p-2.5 rounded-lg border border-white/5 bg-black/20">
        <div className="text-[9px] font-mono text-gray-600 uppercase tracking-widest mb-1">Modern Relevance</div>
        <p className="text-[10px] text-gray-400 leading-relaxed">{profile.modernRelevance}</p>
      </div>
    </div>
  );
};

export default SecurityScoreWidget;
