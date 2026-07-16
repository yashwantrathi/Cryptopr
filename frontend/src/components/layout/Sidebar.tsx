import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FlaskConical, Lock, Microscope, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { path: '/dashboard',   icon: <LayoutDashboard size={17} />, label: 'OVERVIEW',      sub: 'SOC Dashboard' },
  { path: '/lab',         icon: <FlaskConical size={17} />,    label: 'CRYPTO LAB',    sub: '11 modules' },
  { path: '/investigate', icon: <Microscope size={17} />,      label: 'INVESTIGATION', sub: 'Unknown cipher' },
  { path: '/vault',       icon: <Lock size={17} />,            label: 'CRYPTOVAULT',   sub: 'File encryption' },
  { path: '/validate',    icon: <ShieldCheck size={17} />,     label: 'VALIDATION',    sub: 'System health' },
];

const Sidebar = () => {
  return (
    <div
      className="w-60 h-screen flex flex-col hidden md:flex relative z-20 flex-shrink-0"
      style={{
        background: '#fdf9f0',
        borderRight: '2px solid #111111',
        backgroundImage:
          'linear-gradient(to right, rgba(17,17,17,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* ── Logo ─────────────────────────────────────────── */}
      <div
        className="px-5 py-5 flex items-center gap-3 flex-shrink-0"
        style={{ borderBottom: '2px solid #111111' }}
      >
        <div
          className="flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0"
          style={{
            background: '#ff3d81',
            border: '2px solid #111111',
            boxShadow: '3px 3px 0px 0px #111111',
          }}
        >
          <Zap size={19} color="#fdf9f0" />
        </div>
        <div>
          <span
            className="block leading-none"
            style={{
              fontFamily: 'Archivo Black, sans-serif',
              fontSize: '14px',
              color: '#111111',
              letterSpacing: '-0.01em',
            }}
          >
            CRYPTOBREAK
          </span>
        </div>
      </div>

      {/* ── Nav label ────────────────────────────────────── */}
      <div className="px-5 pt-4 pb-2">
        <span
          style={{
            fontFamily: 'Space Mono, monospace',
            fontSize: '9px',
            color: '#111111',
            opacity: 0.32,
            letterSpacing: '0.14em',
          }}
        >
          NAVIGATE
        </span>
      </div>

      {/* ── Navigation ───────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-1 pb-4">
        {navItems.map((item, idx) => (
          <NavLink
            key={idx}
            to={item.path}
            className={({ isActive }) =>
              isActive ? 'nb-nav-item nb-nav-item-active block' : 'nb-nav-item block'
            }
          >
            {({ isActive }) => (
              <>
                <span style={{ color: isActive ? '#fdf9f0' : '#111111', flexShrink: 0 }}>
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className="leading-none mb-0.5 truncate"
                    style={{
                      fontFamily: 'Space Grotesk, sans-serif',
                      fontWeight: 700,
                      fontSize: '11px',
                      letterSpacing: '0.05em',
                      color: isActive ? '#fdf9f0' : '#111111',
                    }}
                  >
                    {item.label}
                  </div>
                  <div
                    className="truncate"
                    style={{
                      fontFamily: 'Space Mono, monospace',
                      fontSize: '9px',
                      color: isActive ? 'rgba(253,249,240,0.6)' : 'rgba(17,17,17,0.38)',
                    }}
                  >
                    {item.sub}
                  </div>
                </div>
                {isActive && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background: '#fdf9f0' }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ── Quick Stats ──────────────────────────────────── */}
      <div className="px-3 pb-3 flex-shrink-0" style={{ borderTop: '2px solid #111111' }}>
        <div className="grid grid-cols-2 gap-2 pt-3 mb-3">
          {[
            { label: 'MODULES', value: '11' },
            { label: 'ALGOS',   value: '6+' },
          ].map(s => (
            <div
              key={s.label}
              className="text-center py-2 px-2 rounded-lg"
              style={{
                border: '2px solid #111111',
                boxShadow: '2px 2px 0px 0px #111111',
                background: '#fdf9f0',
              }}
            >
              <div
                style={{
                  fontFamily: 'Archivo Black, sans-serif',
                  fontSize: '17px',
                  color: '#ff3d81',
                }}
              >
                {s.value}
              </div>
              <div
                style={{
                  fontFamily: 'Space Mono, monospace',
                  fontSize: '8px',
                  color: '#111111',
                  opacity: 0.38,
                  letterSpacing: '0.08em',
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* ── Profile Card ─────────────────────────────── */}
        <div
          className="rounded-[14px] p-3"
          style={{
            border: '2px solid #111111',
            boxShadow: '4px 4px 0px 0px #111111',
            background: '#fdf9f0',
          }}
        >
          <div className="flex items-center gap-2.5">
            {/* Lilac initials box */}
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{
                background: '#c8a2ff',
                border: '2px solid #111111',
                fontFamily: 'Archivo Black, sans-serif',
                fontSize: '11px',
                color: '#111111',
              }}
            >
              YR
            </div>
            <div className="flex-1 min-w-0">
              <div
                style={{
                  fontFamily: 'Space Grotesk, sans-serif',
                  fontWeight: 700,
                  fontSize: '12px',
                  color: '#111111',
                  lineHeight: 1.2,
                }}
              >
                Yash Rathi
              </div>
              {/* Canary TEAM PLAN tag */}
              <span
                style={{
                  display: 'inline-block',
                  marginTop: '3px',
                  padding: '1px 8px',
                  borderRadius: '9999px',
                  background: '#ffd23f',
                  border: '1px solid #111111',
                  fontFamily: 'Space Mono, monospace',
                  fontSize: '8px',
                  fontWeight: 700,
                  color: '#111111',
                  letterSpacing: '0.06em',
                }}
              >
                TEAM PLAN
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
