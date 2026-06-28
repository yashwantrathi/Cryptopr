import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Sword, Shield, ChevronDown, ChevronUp } from 'lucide-react';

interface TheoryPanelProps {
  theory: string;
  attack: string;
  defense: string;
  accentColor?: string;
}

const tabs = [
  { id: 'theory', label: 'Theory', icon: BookOpen, color: 'text-cyber-blue' },
  { id: 'attack', label: 'Attack', icon: Sword, color: 'text-red-400' },
  { id: 'defense', label: 'Defense', icon: Shield, color: 'text-cyber-green' },
] as const;

type TabId = typeof tabs[number]['id'];

const TheoryPanel = ({ theory, attack, defense, accentColor = '#00f0ff' }: TheoryPanelProps) => {
  const [activeTab, setActiveTab] = useState<TabId>('theory');
  const [collapsed, setCollapsed] = useState(false);

  const content = { theory, attack, defense };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card overflow-hidden mb-6"
      style={{ borderColor: `${accentColor}20` }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-3 cursor-pointer border-b border-white/5"
        style={{ background: `linear-gradient(90deg, ${accentColor}0a, transparent)` }}
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: accentColor }} />
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-gray-400">
            Knowledge Base
          </span>
        </div>
        <div className="flex items-center gap-4">
          {/* Tabs */}
          <div className="hidden sm:flex gap-1 bg-black/20 p-1 rounded-lg">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTab(tab.id);
                    setCollapsed(false);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                    activeTab === tab.id
                      ? 'bg-white/10 text-white'
                      : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  <Icon size={12} className={activeTab === tab.id ? tab.color : ''} />
                  {tab.label}
                </button>
              );
            })}
          </div>
          {collapsed ? <ChevronDown size={16} className="text-gray-500" /> : <ChevronUp size={16} className="text-gray-500" />}
        </div>
      </div>

      {/* Content */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="px-5 py-4 text-sm text-gray-300 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: content[activeTab] }}
              />
            </AnimatePresence>

            {/* Mobile tabs */}
            <div className="sm:hidden flex gap-1 px-5 pb-4">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                      activeTab === tab.id ? 'bg-white/10 text-white' : 'text-gray-500'
                    }`}
                  >
                    <Icon size={12} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default TheoryPanel;
