
import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, Wifi, Lock, ArrowRight } from 'lucide-react';
import { fetchPublicIp } from '../utils';

interface SecurityGateProps {
  onAuthorized: (allowedIp: string) => void;
}

export const SecurityGate: React.FC<SecurityGateProps> = ({ onAuthorized }) => {
  const [currentIp, setCurrentIp] = useState<string>('');
  const [inputIp, setInputIp] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const getIp = async () => {
      setIsLoading(true);
      const ip = await fetchPublicIp();
      setCurrentIp(ip);
      setIsLoading(false);
    };
    getIp();
  }, []);

  const handleAuthorize = () => {
    if (!inputIp.trim()) {
      setError('Please enter a target IP address.');
      return;
    }
    // Simple validation
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipPattern.test(inputIp)) {
      setError('Invalid IP format.');
      return;
    }

    if (inputIp === currentIp) {
      onAuthorized(inputIp);
    } else {
      setError(`Access Denied. Your public IP (${currentIp}) does not match the allowed IP.`);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-950">
      <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-blue-500/10 rounded-full">
            <Shield className="w-12 h-12 text-blue-500" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center mb-2">Sentinel Gate</h1>
        <p className="text-zinc-400 text-center text-sm mb-8">
          Secure remote access restricted by Public IP.
        </p>

        <div className="space-y-6">
          <div className="p-4 bg-zinc-800/50 rounded-lg border border-zinc-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Current Detection</span>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] text-green-500 font-medium">ONLINE</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Wifi className="w-5 h-5 text-zinc-400" />
              <span className="mono text-lg font-medium text-white">
                {isLoading ? 'Detecting...' : currentIp}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider ml-1">
              Authorized Network IP
            </label>
            <div className="relative">
              <input
                type="text"
                value={inputIp}
                onChange={(e) => {
                  setInputIp(e.target.value);
                  setError(null);
                }}
                placeholder="0.0.0.0"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 pl-11 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-white mono"
              />
              <Lock className="w-5 h-5 text-zinc-600 absolute left-4 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
              <p className="text-xs text-red-400 leading-tight">{error}</p>
            </div>
          )}

          <button
            onClick={handleAuthorize}
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all group"
          >
            Authenticate Access
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <div className="mt-8 text-center">
          <p className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold">
            End-to-End Encrypted Node
          </p>
        </div>
      </div>
    </div>
  );
};
