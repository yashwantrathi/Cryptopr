import { motion, AnimatePresence } from 'framer-motion';
import { Database, Search, Cpu, Zap, Key } from 'lucide-react';

interface InvestigationGraphProps {
  stage: number;
  result: any;
}

const NODES = [
  { id: 'input', label: 'Raw Data', icon: <Database size={14} />, x: 10, y: 50, color: '#00f0ff', stageReq: 1 },
  { id: 'freq', label: 'Frequency', icon: <BarChartIcon />, x: 35, y: 25, color: '#bc13fe', stageReq: 2 },
  { id: 'ioc', label: 'IoC + Entropy', icon: <Search size={14} />, x: 35, y: 75, color: '#bc13fe', stageReq: 2 },
  { id: 'detect', label: 'Detection', icon: <Cpu size={14} />, x: 60, y: 50, color: '#ef4444', stageReq: 3 },
  { id: 'attack', label: 'Attack Map', icon: <Zap size={14} />, x: 85, y: 35, color: '#facc15', stageReq: 4 },
  { id: 'recover', label: 'Recovery', icon: <Key size={14} />, x: 85, y: 80, color: '#00ff41', stageReq: 5 },
];

const EDGES = [
  { from: 'input', to: 'freq' },
  { from: 'input', to: 'ioc' },
  { from: 'freq', to: 'detect' },
  { from: 'ioc', to: 'detect' },
  { from: 'detect', to: 'attack' },
  { from: 'attack', to: 'recover' },
];

function BarChartIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="20" x2="12" y2="10"></line>
      <line x1="18" y1="20" x2="18" y2="4"></line>
      <line x1="6" y1="20" x2="6" y2="16"></line>
    </svg>
  );
}

export default function InvestigationGraph({ stage, result }: InvestigationGraphProps) {
  // Helpers
  const isActive = (stageReq: number) => stage >= stageReq;
  const isPathActive = (toReq: number) => stage >= toReq;

  const getNodeValue = (id: string) => {
    if (!result) return null;
    switch (id) {
      case 'input': return `${result.metrics.length} chars`;
      case 'freq': return `χ² = ${result.caesar_chi_score}`;
      case 'ioc': return `IC = ${result.metrics.ic}`;
      case 'detect': return `${result.top_cipher}`;
      case 'attack': return `${result.attack_recommendation.name}`;
      case 'recover': return result.auto_attack.executed ? 'Success' : 'Manual';
      default: return null;
    }
  };

  return (
    <div className="glass-card p-4 relative overflow-hidden">
      <div className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mb-2 flex items-center gap-2">
        <Cpu size={12} className="text-cyber-blue" />
        Investigation Pipeline Network
      </div>
      
      <div className="relative w-full h-[180px] bg-black/20 rounded-xl border border-white/5 overflow-hidden">
        {/* SVG layer for edges */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {EDGES.map((edge, i) => {
            const fromNode = NODES.find(n => n.id === edge.from)!;
            const toNode = NODES.find(n => n.id === edge.to)!;
            
            const active = isPathActive(toNode.stageReq);
            
            return (
              <g key={i}>
                {/* Base dim line */}
                <path
                  d={`M ${fromNode.x}% ${fromNode.y}% C ${(fromNode.x + toNode.x)/2}% ${fromNode.y}%, ${(fromNode.x + toNode.x)/2}% ${toNode.y}%, ${toNode.x}% ${toNode.y}%`}
                  fill="none"
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="2"
                />
                {/* Active animated line */}
                {active && (
                  <motion.path
                    d={`M ${fromNode.x}% ${fromNode.y}% C ${(fromNode.x + toNode.x)/2}% ${fromNode.y}%, ${(fromNode.x + toNode.x)/2}% ${toNode.y}%, ${toNode.x}% ${toNode.y}%`}
                    fill="none"
                    stroke={toNode.color}
                    strokeWidth="2"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.6 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                )}
                {/* Flow particle */}
                {active && stage < 6 && (
                  <circle r="2" fill={toNode.color}>
                    <animateMotion
                      dur="2s"
                      repeatCount="indefinite"
                      path={`M ${fromNode.x * 3} ${fromNode.y * 1.8} C ${(fromNode.x + toNode.x)/2 * 3} ${fromNode.y * 1.8}, ${(fromNode.x + toNode.x)/2 * 3} ${toNode.y * 1.8}, ${toNode.x * 3} ${toNode.y * 1.8}`}
                      calcMode="linear"
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>

        {/* HTML layer for nodes */}
        {NODES.map((node) => {
          const active = isActive(node.stageReq);
          const val = getNodeValue(node.id);
          
          return (
            <motion.div
              key={node.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 z-10"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              initial={{ scale: 0.8, opacity: 0.2 }}
              animate={{ 
                scale: active ? 1 : 0.8, 
                opacity: active ? 1 : 0.2 
              }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <div 
                className="w-8 h-8 rounded-full border-2 flex items-center justify-center relative bg-[#0d0d1a]"
                style={{ 
                  borderColor: active ? node.color : 'rgba(255,255,255,0.1)',
                  boxShadow: active ? `0 0 15px ${node.color}40` : 'none'
                }}
              >
                <div style={{ color: active ? node.color : '#555' }}>
                  {node.icon}
                </div>
                {/* Active pulse */}
                {active && stage === node.stageReq && (
                  <motion.div
                    className="absolute inset-0 rounded-full border-2"
                    style={{ borderColor: node.color }}
                    animate={{ scale: [1, 1.8], opacity: [0.8, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                )}
              </div>
              
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-mono uppercase font-bold text-gray-400 whitespace-nowrap bg-[#0d0d1a] px-1 rounded">
                  {node.label}
                </span>
                <AnimatePresence>
                  {active && val && (
                    <motion.span 
                      initial={{ opacity: 0, y: -2 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-[9px] font-mono font-bold whitespace-nowrap bg-[#0d0d1a]/80 backdrop-blur-sm px-1 rounded mt-0.5"
                      style={{ color: node.color }}
                    >
                      {val}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
