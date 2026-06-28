import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ShieldAlert, Lock, FlaskConical, Microscope } from 'lucide-react';


import { motion } from 'framer-motion';

const Sidebar = () => {
  const primaryItems = [
    { path: '/dashboard',   icon: <LayoutDashboard size={20} />, label: 'Overview',             sub: 'SOC Dashboard' },
    { path: '/lab',         icon: <FlaskConical size={20} />,    label: 'Crypto Attack Lab',    sub: '8 modules · unified' },
    { path: '/investigate', icon: <Microscope size={20} />,      label: 'Investigation Lab',    sub: 'Unknown cipher analysis' },
    { path: '/vault',       icon: <Lock size={20} />,            label: 'CryptoVault PDF',      sub: 'File encryption' },
  ];


  return (
    <div className="w-64 h-screen bg-cyber-darker border-r border-white/5 flex flex-col pt-6 hidden md:flex relative z-20">
      {/* Logo */}
      <div className="px-6 mb-8 flex items-center gap-3">
        <ShieldAlert className="w-8 h-8 text-cyber-blue" />
        <div>
          <span className="text-lg font-bold tracking-widest neon-text-blue block leading-none">CIPHERFORGE</span>
          <span className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">CipherForge Platform</span>
        </div>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto px-4 space-y-1.5">
        <div className="text-xs font-mono text-gray-600 uppercase tracking-widest mb-3 px-2">
          Navigation
        </div>

        {primaryItems.map((item, idx) => (
          <NavLink
            key={idx}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
                isActive
                  ? 'bg-cyber-blue/10 text-cyber-blue neon-border-blue border'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className={`${isActive ? 'text-cyber-blue' : 'group-hover:text-cyber-blue'} transition-colors shrink-0`}>
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm leading-none mb-0.5 truncate">{item.label}</div>
                  <div className="text-[10px] font-mono text-gray-600 truncate">{item.sub}</div>
                </div>
                {isActive && (
                  <motion.div
                    layoutId="activeSidebarTab"
                    className="absolute left-0 w-1 h-8 bg-cyber-blue rounded-r-md"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-white/5 mt-auto space-y-3">
        {/* Quick module count */}
        <div className="grid grid-cols-2 gap-2 text-center">
          {[
            { label: 'Modules', value: '8' },
            { label: 'Algorithms', value: '6+' },
          ].map(s => (
            <div key={s.label} className="glass-card py-2 px-3">
              <div className="text-sm font-bold text-cyber-blue font-mono">{s.value}</div>
              <div className="text-[9px] text-gray-600 font-mono uppercase">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="bg-cyber-card p-3 rounded-xl border border-cyber-purple/30 relative overflow-hidden group">
          <div className="absolute inset-0 bg-cyber-purple/10 group-hover:bg-cyber-purple/20 transition-colors" />
          <h4 className="text-xs font-bold text-cyber-purple mb-1 relative z-10">System Status</h4>
          <div className="flex items-center gap-2 relative z-10">
            <div className="w-2 h-2 rounded-full bg-cyber-green animate-pulse" />
            <span className="text-[10px] text-gray-400 font-mono">Backend Secure · API v1.0</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
