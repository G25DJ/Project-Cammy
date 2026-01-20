
import React, { useState, useEffect } from 'react';
import { SecurityGate } from './components/SecurityGate';
import { Dashboard } from './components/Dashboard';
import { AppState } from './types';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.SETUP);
  const [allowedIp, setAllowedIp] = useState<string | null>(null);

  // Persistence for the session if needed
  useEffect(() => {
    const storedIp = sessionStorage.getItem('authorized_ip');
    if (storedIp) {
      setAllowedIp(storedIp);
      setAppState(AppState.MONITORING);
    }
  }, []);

  const handleAuthorized = (ip: string) => {
    setAllowedIp(ip);
    setAppState(AppState.MONITORING);
    sessionStorage.setItem('authorized_ip', ip);
  };

  const handleLogout = () => {
    setAllowedIp(null);
    setAppState(AppState.SETUP);
    sessionStorage.removeItem('authorized_ip');
  };

  return (
    <div className="w-full min-h-screen">
      {appState === AppState.SETUP && (
        <SecurityGate onAuthorized={handleAuthorized} />
      )}
      {appState === AppState.MONITORING && allowedIp && (
        <Dashboard allowedIp={allowedIp} onLogout={handleLogout} />
      )}
    </div>
  );
};

export default App;
