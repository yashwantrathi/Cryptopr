import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal } from 'lucide-react';

export interface LogEntry {
  id: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error' | 'system';
  timestamp?: string;
}

interface AttackLogProps {
  entries: LogEntry[];
  title?: string;
  maxHeight?: string;
}

const typeStyles = {
  info: 'text-gray-300',
  warning: 'text-yellow-400',
  success: 'text-cyber-green',
  error: 'text-red-400',
  system: 'text-cyber-blue',
};

const typePrefixes = {
  info: '[INFO]',
  warning: '[WARN]',
  success: '[DONE]',
  error: '[FAIL]',
  system: '[SYS ]',
};

const AttackLog = ({ entries, title = 'Attack Log', maxHeight = '280px' }: AttackLogProps) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

  const now = () => new Date().toLocaleTimeString('en-US', { hour12: false });

  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5 bg-black/20">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/70" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
          <div className="w-3 h-3 rounded-full bg-cyber-green/70" />
        </div>
        <Terminal size={14} className="text-gray-500 ml-2" />
        <span className="text-xs font-mono text-gray-500">{title}</span>
        <span className="ml-auto text-xs font-mono text-gray-600">{entries.length} entries</span>
      </div>

      {/* Log Body */}
      <div
        className="overflow-y-auto p-4 space-y-1 font-mono text-xs bg-black/30"
        style={{ maxHeight }}
      >
        {entries.length === 0 ? (
          <div className="text-gray-600 text-center py-6">
            Awaiting attack initialization...
          </div>
        ) : (
          <AnimatePresence>
            {entries.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
                className={`flex gap-2 ${typeStyles[entry.type]}`}
              >
                <span className="text-gray-600 shrink-0">{entry.timestamp || now()}</span>
                <span className="shrink-0 font-bold">{typePrefixes[entry.type]}</span>
                <span className="break-all">{entry.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default AttackLog;
