import Sidebar from './Sidebar';
import { Outlet, useLocation } from 'react-router-dom';

const PAGE_TITLES: Record<string, { title: string; sub: string }> = {
  '/dashboard':   { title: 'DASHBOARD',    sub: 'Security Operations Center' },
  '/lab':         { title: 'CRYPTO LAB',   sub: 'Attack module workspace' },
  '/investigate': { title: 'INVESTIGATION',sub: 'Unknown cipher analysis' },
  '/vault':       { title: 'CRYPTOVAULT',  sub: 'Time-locked encryption' },
  '/validate':    { title: 'VALIDATION',   sub: 'System health checks' },
};

const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const meta = PAGE_TITLES[location.pathname] ?? { title: 'CRYPTOBREAK', sub: 'Platform' };
  const isDashboard = location.pathname === '/dashboard';

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{
        background: '#fdf9f0',
        backgroundImage:
          'linear-gradient(to right, rgba(17,17,17,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.05) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        color: '#111111',
      }}
    >
      {/* Sidebar — always Neubrutalist cream */}
      <Sidebar />

      <div className="flex-1 flex flex-col relative overflow-hidden">

        {/* ── TOP HEADER ─────────────────────────────────────── */}
        <header
          className="flex items-center justify-between px-8 flex-shrink-0 relative z-10"
          style={{
            height: '72px',
            background: '#fdf9f0',
            borderBottom: '2px solid #111111',
          }}
        >
          {/* Left: Page title */}
          <div>
            <h1
              style={{
                fontFamily: 'Archivo Black, sans-serif',
                fontSize: '26px',
                color: '#111111',
                letterSpacing: '-0.02em',
                textTransform: 'uppercase',
                lineHeight: 1,
              }}
            >
              {meta.title}
            </h1>
            <p
              style={{
                fontFamily: 'Space Grotesk, sans-serif',
                fontSize: '12px',
                color: 'rgba(17,17,17,0.5)',
                fontWeight: 500,
                marginTop: '3px',
              }}
            >
              {meta.sub}
            </p>
          </div>


        </header>

        {/* ── MAIN CONTENT ───────────────────────────────────── */}
        {/* nb-inner class triggers all the dark→cream CSS overrides */}
        <main className="nb-inner flex-1 overflow-y-auto relative z-10 flex flex-col min-h-0">
          {isDashboard ? (
            <div className="p-8">
              <Outlet />
            </div>
          ) : (
            /* Non-dashboard pages (CryptoLab, Vault, etc.) — full height, no padding */
            <div className="flex-1 flex flex-col min-h-0 [&>div]:flex-1">
              <Outlet />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
