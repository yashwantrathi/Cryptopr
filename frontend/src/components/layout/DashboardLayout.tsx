import Sidebar from './Sidebar';
import { Outlet } from 'react-router-dom';

const DashboardLayout: React.FC = () => {
  return (
    <div className="flex h-screen bg-cyber-dark overflow-hidden font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col relative">
        {/* Subtle background grid for main content area */}
        <div className="absolute inset-0 bg-cyber-grid bg-grid-animation opacity-5 pointer-events-none" />
        
        {/* Top Header */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-cyber-darker/50 backdrop-blur-md relative z-10">
          <h1 className="text-xl font-mono text-gray-300">Target Environment: <span className="text-cyber-blue animate-pulse">Online</span></h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
              <div className="w-2 h-2 rounded-full bg-cyber-purple animate-ping" />
              <span className="text-sm text-gray-300">Session Active</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto relative z-10 flex flex-col min-h-0">
          <div className="flex-1 flex flex-col min-h-0 p-8 [&>div]:flex-1">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
