
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Activity, 
  Camera, 
  AlertCircle, 
  History, 
  Settings as SettingsIcon, 
  LogOut,
  Maximize2,
  Mic,
  Volume2
} from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { DetectionLog } from '../types';
import { blobToBase64, encode, decode, decodeAudioData } from '../utils';

interface DashboardProps {
  allowedIp: string;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ allowedIp, onLogout }) => {
  const [logs, setLogs] = useState<DetectionLog[]>([]);
  const [isAiActive, setIsAiActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'streaming' | 'alert'>('idle');
  const [aiInsight, setAiInsight] = useState<string>('Initializing neural patterns...');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Function to add a log entry
  const addLog = useCallback((message: string, type: 'info' | 'warning' | 'critical' = 'info') => {
    setLogs(prev => [
      {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
        message,
        type
      },
      ...prev.slice(0, 49) // Keep last 50
    ]);
  }, []);

  const stopSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    setIsAiActive(false);
    setStatus('idle');
    addLog('AI Surveillance Session Terminated', 'info');
  }, [addLog]);

  const startAiSurveillance = async () => {
    try {
      if (!process.env.API_KEY) {
        alert("API Key missing. Please ensure environment variable is set.");
        return;
      }

      setIsAiActive(true);
      setStatus('streaming');
      addLog('Initializing AI Vision Protocol...', 'info');

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Initialize Audio for Output
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            addLog('AI Secure Tunnel Established', 'info');
            setAiInsight('Guardian AI is now watching your perimeter.');
            
            // Start video frame streaming
            const streamInterval = setInterval(async () => {
              if (videoRef.current && canvasRef.current && sessionRef.current) {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  canvas.width = video.videoWidth / 2; // Scale down for bandwidth
                  canvas.height = video.videoHeight / 2;
                  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                  
                  canvas.toBlob(async (blob) => {
                    if (blob && sessionRef.current) {
                      const base64Data = await blobToBase64(blob);
                      sessionRef.current.sendRealtimeInput({
                        media: { data: base64Data, mimeType: 'image/jpeg' }
                      });
                    }
                  }, 'image/jpeg', 0.6);
                }
              } else {
                clearInterval(streamInterval);
              }
            }, 1000); // 1 FPS for monitoring is efficient
          },
          onmessage: async (message: LiveServerMessage) => {
            // Process Audio Response (if any)
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && audioContextRef.current) {
              const ctx = audioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }

            // In a real app we'd use transcription to update aiInsight
            // For now, we simulate the analysis updates based on turnComplete
            if (message.serverContent?.turnComplete) {
              // Usually the model describes what it sees
              // We'll update the insight here if we had transcription
            }

            // Check for interruptions
            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error('Gemini Error:', e);
            addLog('AI Surveillance Error: ' + e.toString(), 'critical');
            stopSession();
          },
          onclose: () => {
            addLog('AI Surveillance Connection Closed', 'info');
            stopSession();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: 'You are a professional security guard monitoring a private camera feed. Analyze the video feed for human presence, unauthorized movement, or suspicious activity. If you see something noteworthy, announce it concisely through audio. Be vigilant and serious.',
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } }
          }
        }
      });

      sessionRef.current = await sessionPromise;

    } catch (err) {
      console.error(err);
      addLog('Failed to initialize AI', 'critical');
      setIsAiActive(false);
    }
  };

  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 720 },
          audio: true 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        addLog('Hardware initialized: Camera & Microphone active', 'info');
      } catch (err) {
        addLog('Hardware Error: Access denied to media devices', 'critical');
      }
    }
    startCamera();

    return () => {
      stopSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col h-screen bg-black overflow-hidden font-sans">
      {/* Header */}
      <header className="h-16 border-b border-zinc-800 bg-zinc-950 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-red-500 w-2.5 h-2.5 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
          <h1 className="text-xl font-bold tracking-tight">SENTINEL-NODE <span className="text-zinc-500 font-normal">v2.5.0</span></h1>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-tighter">Access IP</span>
            <span className="mono text-xs text-blue-400 font-medium">{allowedIp}</span>
          </div>
          <div className="h-8 w-[1px] bg-zinc-800" />
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Terminate
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Feed & Controls */}
        <div className="flex-1 flex flex-col p-6 gap-6 min-w-0 overflow-y-auto">
          {/* Main Monitor */}
          <div className="relative group bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 aspect-video shadow-2xl">
            <video 
              ref={videoRef}
              autoPlay 
              muted 
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />
            <canvas ref={canvasRef} className="hidden" />
            
            {/* Overlay UI */}
            <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-lg flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${isAiActive ? 'bg-blue-500 animate-pulse' : 'bg-zinc-500'}`} />
                  <span className="text-[10px] font-bold text-white uppercase tracking-widest">
                    {isAiActive ? 'AI Surveillance Active' : 'Standby Mode'}
                  </span>
                </div>
                <div className="bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-lg">
                  <span className="text-[10px] font-mono text-white/80">REC: {new Date().toLocaleTimeString()}</span>
                </div>
              </div>

              <div className="flex justify-between items-end">
                <div className="flex gap-2 pointer-events-auto">
                  <button className="p-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-lg hover:bg-white/10 transition-colors">
                    <Maximize2 className="w-4 h-4 text-white" />
                  </button>
                  <button className="p-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-lg hover:bg-white/10 transition-colors">
                    <Camera className="w-4 h-4 text-white" />
                  </button>
                </div>
                <div className="flex gap-2 pointer-events-auto">
                   <button className="p-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-lg hover:bg-white/10 transition-colors">
                    <Volume2 className="w-4 h-4 text-white" />
                  </button>
                </div>
              </div>
            </div>

            {!isAiActive && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[2px]">
                <button 
                  onClick={startAiSurveillance}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-3 transition-all transform hover:scale-105 shadow-xl shadow-blue-600/20"
                >
                  <Activity className="w-5 h-5" />
                  Activate AI Guardian
                </button>
              </div>
            )}
          </div>

          {/* AI Insights & Secondary Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
            <div className="md:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex items-start gap-4">
              <div className="p-3 bg-blue-500/10 rounded-xl">
                <Mic className="w-6 h-6 text-blue-500" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2">Live AI Analysis</h3>
                <p className="text-lg font-medium text-white leading-relaxed italic">
                  "{aiInsight}"
                </p>
                {isAiActive && (
                  <div className="mt-4 flex gap-3">
                    <button 
                      onClick={stopSession}
                      className="text-xs font-bold text-red-500 hover:underline"
                    >
                      Disable Analysis
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <SettingsIcon className="w-4 h-4" />
                  System Stats
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-500">Latency</span>
                    <span className="text-green-500 font-mono">24ms</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-500">Network Load</span>
                    <span className="text-zinc-300 font-mono">1.2 MB/s</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-500">Uptime</span>
                    <span className="text-zinc-300 font-mono">00:42:15</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-zinc-800 mt-4">
                 <button className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-bold transition-colors">
                  VIEW FULL ARCHIVE
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Sidebar */}
        <aside className="w-96 border-l border-zinc-800 bg-zinc-950 flex flex-col hidden xl:flex">
          <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-blue-500" />
              Activity Log
            </h2>
            <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">LIVE</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {logs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center opacity-30">
                <AlertCircle className="w-12 h-12 mb-4" />
                <p className="text-sm text-center">No security events detected</p>
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl animate-in fade-in slide-in-from-right-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ${
                      log.type === 'critical' ? 'bg-red-500/20 text-red-500' :
                      log.type === 'warning' ? 'bg-amber-500/20 text-amber-500' :
                      'bg-blue-500/20 text-blue-500'
                    }`}>
                      {log.type}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-200 leading-snug">{log.message}</p>
                </div>
              ))
            )}
          </div>

          <div className="p-6 border-t border-zinc-800 bg-zinc-900/30">
            <div className="flex items-center gap-3 p-3 bg-zinc-800/50 rounded-lg">
               <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
               <span className="text-xs font-medium text-zinc-400">Node Status: <span className="text-white">Secure</span></span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
