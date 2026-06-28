import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import DashboardLayout from './components/layout/DashboardLayout';
import Dashboard from './pages/Dashboard';
import CryptoLab from './pages/CryptoLab';
import CryptoVault from './pages/CryptoVault';
import InvestigationLab from './pages/InvestigationLab';
import SystemValidation from './pages/SystemValidation';


function App() {
  return (
    <Router>
      <div className="min-h-screen bg-cyber-dark text-white font-sans overflow-x-hidden selection:bg-cyber-blue selection:text-black">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/" element={<DashboardLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="lab" element={<CryptoLab />} />
            <Route path="vault" element={<CryptoVault />} />
            <Route path="investigate" element={<InvestigationLab />} />
            <Route path="validate" element={<SystemValidation />} />
            {/* Redirect old direct-module routes into the unified lab */}
            <Route path="modules/caesar"     element={<Navigate to="/lab" replace />} />
            <Route path="modules/frequency"  element={<Navigate to="/lab" replace />} />
            <Route path="modules/playfair"   element={<Navigate to="/lab" replace />} />
            <Route path="modules/hill"       element={<Navigate to="/lab" replace />} />
            <Route path="modules/rsa"        element={<Navigate to="/lab" replace />} />
            <Route path="modules/hash"       element={<Navigate to="/lab" replace />} />
            <Route path="modules/dh"         element={<Navigate to="/lab" replace />} />
            <Route path="modules/comparison" element={<Navigate to="/lab" replace />} />
            {/* Module routes will go here */}
          </Route>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
