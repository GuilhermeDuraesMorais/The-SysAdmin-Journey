/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Monitor, Server, Network, Terminal, Info, LayoutGrid, MousePointer2, Plus, Activity, X, Save, Link as LinkIcon, Send, CheckCircle2, AlertTriangle, Ticket } from 'lucide-react';
import { Device, DeviceType, Connection, GameState, ActivePing } from './types';
import { LEVELS } from './constants';

// Utilitário para converter IP para número inteiro
const ipToLong = (ip: string) => {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) return 0;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
};

export default function App() {
  // Estado do jogo conforme solicitado
  const [gameState, setGameState] = useState<GameState>({
    devices: [] as Device[],
    connections: [] as Connection[],
    currentLevel: 1,
    score: 0,
    logs: [
      "Bem-vindo ao Centro de Operações de Rede (NOC).",
      "Arraste os dispositivos da barra lateral para começar a montar sua topologia.",
      "Clique e arraste de um dispositivo a outro para passar o cabeamento."
    ],
    activePings: [] as ActivePing[]
  });

  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const [pingingFrom, setPingingFrom] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [showLevelComplete, setShowLevelComplete] = useState(false);

  const mapRef = useRef<HTMLDivElement>(null);
  const logEndRef = useRef<HTMLDivElement>(null);
  const currentLevelData = LEVELS.find(l => l.id === gameState.currentLevel) || LEVELS[0];

  // Inicializar nível
  useEffect(() => {
    const level = LEVELS.find(l => l.id === gameState.currentLevel);
    if (level) {
      setGameState(prev => ({
        ...prev,
        devices: level.initialState.devices || [],
        connections: level.initialState.connections || [],
        activePings: []
      }));
    }
  }, [gameState.currentLevel]);

  // Atualizar posição do mouse para o desenho do cabo temporário
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (connectingFrom && mapRef.current) {
        const rect = mapRef.current.getBoundingClientRect();
        setMousePos({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        });
      }
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    return () => window.removeEventListener('mousemove', handleGlobalMouseMove);
  }, [connectingFrom]);

  // Limpar pings ativos após animação
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setGameState(prev => ({
        ...prev,
        activePings: prev.activePings.filter(p => now - p.startTime < 2000)
      }));
    }, 100);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll logs
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState.logs]);

  const addLog = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    const prefix = type === 'success' ? '✓' : type === 'error' ? '✗' : '>';
    setGameState(prev => ({
      ...prev,
      logs: [...prev.logs, `[${new Date().toLocaleTimeString()}] ${prefix} ${msg}`].slice(-10)
    }));
  };

  // Lógica de Conectividade
  const validateConnectivity = (id1: string, id2: string) => {
    const d1 = gameState.devices.find(d => d.id === id1);
    const d2 = gameState.devices.find(d => d.id === id2);

    if (!d1 || !d2) return false;
    if (d1.ip === '0.0.0.0' || d2.ip === '0.0.0.0') return false;

    const ip1 = ipToLong(d1.ip);
    const mask1 = ipToLong(d1.mask);
    const ip2 = ipToLong(d2.ip);
    const mask2 = ipToLong(d2.mask);

    // Verifica se estão na mesma sub-rede
    const net1 = (ip1 & mask1) >>> 0;
    const net2 = (ip2 & mask2) >>> 0;

    return net1 === net2 && mask1 === mask2;
  };

  const handlePing = (fromId: string, toId: string) => {
    const from = gameState.devices.find(d => d.id === fromId);
    const to = gameState.devices.find(d => d.id === toId);
    if (!from || !to) return false;

    if (validateConnectivity(fromId, toId)) {
      const newPing: ActivePing = {
        id: `ping-${Date.now()}`,
        fromId,
        toId,
        startTime: Date.now()
      };
      setGameState(prev => ({
        ...prev,
        activePings: [...prev.activePings, newPing]
      }));
      addLog(`Ping bem-sucedido de ${from.name} para ${to.name}`, 'success');
      return true;
    } else {
      addLog(`Falha no Ping: ${from.name} e ${to.name} em sub-redes diferentes ou sem IP.`, 'error');
      return false;
    }
  };

  const checkLevel = () => {
    if (currentLevelData.validation(gameState)) {
      showVictoryScreen();
      addLog("Nível validado com sucesso!", "success");
    } else {
      addLog("Configuração incorreta. Verifique IPs, Máscaras e Conexões.", "error");
    }
  };

  const showVictoryScreen = () => {
    setShowLevelComplete(true);
  };

  const nextLevel = () => {
    if (gameState.currentLevel < LEVELS.length) {
      setGameState(prev => ({
        ...prev,
        currentLevel: prev.currentLevel + 1,
        logs: [...prev.logs, `Iniciando Nível ${prev.currentLevel + 1}...`]
      }));
      setShowLevelComplete(false);
    } else {
      addLog("Você completou todos os níveis disponíveis!", "success");
      setShowLevelComplete(false);
    }
  };

  const removeDevice = (id: string) => {
    setGameState(prev => ({
      ...prev,
      devices: prev.devices.filter(d => d.id !== id),
      connections: prev.connections.filter(c => c.from !== id && c.to !== id)
    }));
    addLog(`Dispositivo removido.`, 'info');
  };

  const removeConnection = (from: string, to: string) => {
    setGameState(prev => ({
      ...prev,
      connections: prev.connections.filter(c => !((c.from === from && c.to === to) || (c.from === to && c.to === from)))
    }));
    addLog(`Cabo removido.`, 'info');
  };

  // Handlers de UI
  const handleSidebarDragStart = (e: React.DragEvent, type: DeviceType) => {
    e.dataTransfer.setData('deviceType', type);
  };

  const handleDropOnMap = (e: React.DragEvent) => {
    e.preventDefault();
    if (!mapRef.current) return;

    const rect = mapRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const type = e.dataTransfer.getData('deviceType') as DeviceType;

    if (type) {
      const newDevice: Device = {
        id: `${type.toLowerCase()}-${Date.now()}`,
        type,
        x,
        y,
        ip: '0.0.0.0',
        mask: '255.255.255.0',
        gateway: '0.0.0.0',
        name: `${type}_${gameState.devices.filter(d => d.type === type).length + 1}`
      };

      setGameState(prev => ({
        ...prev,
        devices: [...prev.devices, newDevice]
      }));
    }
  };

  const startCabling = (e: React.MouseEvent, deviceId: string) => {
    e.stopPropagation();
    setConnectingFrom(deviceId);
  };

  const finishCabling = (e: React.MouseEvent, toDeviceId: string) => {
    e.stopPropagation();
    if (connectingFrom && connectingFrom !== toDeviceId) {
      const exists = gameState.connections.some(c => 
        (c.from === connectingFrom && c.to === toDeviceId) || 
        (c.from === toDeviceId && c.to === connectingFrom)
      );

      if (!exists) {
        setGameState(prev => ({
          ...prev,
          connections: [...prev.connections, { from: connectingFrom, to: toDeviceId }]
        }));
      }
    }
    setConnectingFrom(null);
  };

  const updateDeviceConfig = (id: string, ip: string, mask: string) => {
    const device = gameState.devices.find(d => d.id === id);
    if (device) {
      setGameState(prev => ({
        ...prev,
        devices: prev.devices.map(d => d.id === id ? { ...d, ip, mask } : d)
      }));
      addLog(`Configuração de ${device.name} atualizada: IP ${ip}, Máscara ${mask}`, 'info');
    }
    setEditingDeviceId(null);
  };

  const editingDevice = gameState.devices.find(d => d.id === editingDeviceId);

  return (
    <div className="flex flex-col h-screen bg-[#020617] text-slate-200 font-mono overflow-hidden relative" onMouseUp={() => setConnectingFrom(null)}>
      {/* CRT Overlay & Vignette */}
      <div className="crt-overlay" />
      
      {/* Header Superior */}
      <header className="h-14 border-b border-cyan-500/30 glass-panel flex items-center justify-between px-6 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-cyan-500/10 rounded border border-cyan-500/40 flex items-center justify-center neon-glow-active">
            <Activity className="w-5 h-5 text-cyan-400" />
          </div>
          <h1 className="text-lg font-bold tracking-widest led-title uppercase">The SysAdmin Journey</h1>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={checkLevel}
            className="px-4 py-1.5 bg-cyan-500/10 border border-cyan-500/40 rounded text-[10px] font-bold text-cyan-400 hover:bg-cyan-500 hover:text-black transition-all flex items-center gap-2"
          >
            <CheckCircle2 className="w-3 h-3" /> VERIFICAR CONFIGURAÇÃO
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Barra Lateral */}
        <aside className="w-20 border-r border-cyan-500/30 glass-panel flex flex-col items-center py-8 gap-8 z-20">
          <div 
            draggable 
            onDragStart={(e) => handleSidebarDragStart(e, 'PC')}
            className="w-12 h-12 rounded-lg border border-cyan-900/50 bg-cyan-900/10 flex items-center justify-center cursor-grab active:cursor-grabbing hover:border-cyan-400 hover:bg-cyan-400/10 transition-all group hud-corner"
          >
            <Monitor className="w-6 h-6 text-cyan-600 group-hover:text-cyan-400" />
          </div>
          <div 
            draggable 
            onDragStart={(e) => handleSidebarDragStart(e, 'Switch')}
            className="w-12 h-12 rounded-lg border border-cyan-900/50 bg-cyan-900/10 flex items-center justify-center cursor-grab active:cursor-grabbing hover:border-cyan-400 hover:bg-cyan-400/10 transition-all group hud-corner"
          >
            <Network className="w-6 h-6 text-cyan-600 group-hover:text-cyan-400" />
          </div>
          <div 
            draggable 
            onDragStart={(e) => handleSidebarDragStart(e, 'Server')}
            className="w-12 h-12 rounded-lg border border-cyan-900/50 bg-cyan-900/10 flex items-center justify-center cursor-grab active:cursor-grabbing hover:border-cyan-400 hover:bg-cyan-400/10 transition-all group hud-corner"
          >
            <Server className="w-6 h-6 text-cyan-600 group-hover:text-cyan-400" />
          </div>
        </aside>

        {/* Mapa */}
        <main 
          className="flex-1 relative overflow-hidden bg-[#020617]"
          onClick={() => {
            if (pingingFrom) {
              setPingingFrom(null);
              addLog("Modo Ping cancelado.", "info");
            }
            if (connectingFrom) {
              setConnectingFrom(null);
              addLog("Modo Cablagem cancelado.", "info");
            }
          }}
        >
          <div className="absolute inset-0 grid-bg opacity-40" />
          
          <div 
            ref={mapRef}
            onDrop={handleDropOnMap}
            onDragOver={(e) => e.preventDefault()}
            className="absolute inset-0 z-10"
          >
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {gameState.connections.map((conn, i) => {
                const from = gameState.devices.find(d => d.id === conn.from);
                const to = gameState.devices.find(d => d.id === conn.to);
                if (!from || !to) return null;
                return (
                  <g key={i} className="pointer-events-auto cursor-pointer" onClick={() => removeConnection(conn.from, conn.to)}>
                    <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#22d3ee" strokeWidth="6" className="opacity-0 hover:opacity-10 transition-opacity" />
                    <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#22d3ee" strokeWidth="2" className="opacity-40 cable-glow cable-active" />
                    {/* Constant subtle data flow point */}
                    <motion.circle
                      r="1.5"
                      fill="#22d3ee"
                      initial={{ cx: from.x, cy: from.y, opacity: 0 }}
                      animate={{ 
                        cx: [from.x, to.x], 
                        cy: [from.y, to.y],
                        opacity: [0, 0.8, 0]
                      }}
                      transition={{ 
                        duration: 3, 
                        repeat: Infinity, 
                        ease: "linear",
                        delay: i * 0.5 // Offset each cable's flow
                      }}
                    />
                  </g>
                );
              })}
              
              {/* Animação do Pacote (Ping) - Tráfego de Dados */}
              {gameState.activePings.map((ping) => {
                const from = gameState.devices.find(d => d.id === ping.fromId);
                const to = gameState.devices.find(d => d.id === ping.toId);
                if (!from || !to) return null;
                return (
                  <motion.circle
                    key={ping.id}
                    r="3"
                    fill="#a3e635"
                    initial={{ cx: from.x, cy: from.y }}
                    animate={{ cx: to.x, cy: to.y }}
                    transition={{ duration: 1.2, ease: "easeInOut" }}
                    className="shadow-[0_0_15px_#a3e635]"
                  />
                );
              })}

              {connectingFrom && (
                <line x1={gameState.devices.find(d => d.id === connectingFrom)?.x} y1={gameState.devices.find(d => d.id === connectingFrom)?.y} x2={mousePos.x} y2={mousePos.y} stroke="#fbbf24" strokeWidth="2" strokeDasharray="4" className="opacity-80" />
              )}
            </svg>

            {gameState.devices.map((device) => {
              const isConfigured = device.ip !== '0.0.0.0';
              const isConnected = gameState.connections.some(c => c.from === device.id || c.to === device.id);
              const statusClass = isConfigured ? 'node-status-ok' : (!isConnected ? 'node-status-disconnected' : '');

              return (
                <motion.div
                  key={device.id}
                  className="absolute flex flex-col items-center group"
                  style={{ left: device.x - 35, top: device.y - 35 }}
                  onMouseDown={(e) => startCabling(e, device.id)}
                  onMouseUp={(e) => {
                    if (connectingFrom) finishCabling(e, device.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (pingingFrom && pingingFrom !== device.id) {
                      handlePing(pingingFrom, device.id);
                      setPingingFrom(null);
                    }
                  }}
                >
                  <div className="node-container">
                    <div className={`node-outer-ring ${statusClass} ${connectingFrom === device.id || pingingFrom === device.id ? 'neon-glow-active' : ''}`} />
                    <div className="node-inner-circle">
                      {device.type === 'PC' && <Monitor className="w-6 h-6 text-cyan-400" />}
                      {device.type === 'Switch' && <Network className="w-6 h-6 text-cyan-400" />}
                      {device.type === 'Server' && <Server className="w-6 h-6 text-cyan-400" />}
                    </div>
                    
                    {/* Botões de Ação */}
                    <div className="absolute -top-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <button onClick={(e) => { e.stopPropagation(); setEditingDeviceId(device.id); }} className="p-1 bg-cyan-900 border border-cyan-500/40 rounded hover:bg-cyan-500 hover:text-black" title="Configurar IP"><Plus className="w-3 h-3" /></button>
                      {device.type === 'PC' && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setPingingFrom(device.id);
                            addLog(`Modo Ping Ativo: Selecione o destino para ${device.name}.`, 'info');
                          }} 
                          className="p-1 bg-amber-900 border border-amber-500/40 rounded hover:bg-amber-500 hover:text-black"
                          title="Enviar Ping"
                        >
                          <Send className="w-3 h-3" />
                        </button>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); removeDevice(device.id); }} className="p-1 bg-red-900 border border-red-500/40 rounded hover:bg-red-500 hover:text-black" title="Remover"><X className="w-3 h-3" /></button>
                    </div>
                  </div>
                  <div className="mt-2 terminal-label">
                    {device.name}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </main>

        {/* Ticket Sidebar */}
        <aside className="w-80 border-l border-cyan-500/30 glass-panel p-6 flex flex-col gap-6 z-20">
          <div className="flex items-center gap-2 text-cyan-400 mb-2">
            <Ticket className="w-5 h-5" />
            <h2 className="text-xs font-bold uppercase tracking-widest led-title">Ticket de Suporte</h2>
          </div>
          <div className="p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-lg hud-corner">
            <h3 className="text-sm font-bold text-cyan-400 mb-2 led-title">{currentLevelData.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed italic mb-4">"{currentLevelData.description}"</p>
            <div className="p-3 bg-black/40 rounded border border-cyan-900/30">
              <p className="text-[10px] font-bold text-cyan-700 uppercase mb-1">Objetivo Técnico:</p>
              <p className="text-[11px] text-cyan-300">{currentLevelData.objective}</p>
            </div>
          </div>
        </aside>
      </div>

      {/* Console Inferior (Terminal Style) */}
      <footer className="h-40 border-t border-cyan-500/30 glass-panel p-4 flex flex-col z-30 font-mono">
        <div className="flex items-center gap-2 mb-2 border-b border-cyan-500/20 pb-1">
          <Terminal size={14} className="text-cyan-400" />
          <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">System Console</span>
          <div className="ml-auto flex gap-1.5">
            <div className="w-2 h-2 rounded-full bg-red-500/30 border border-red-500/50" />
            <div className="w-2 h-2 rounded-full bg-amber-500/30 border border-amber-500/50" />
            <div className="w-2 h-2 rounded-full bg-emerald-500/30 border border-emerald-500/50" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto pr-4 space-y-1 custom-scrollbar">
          {gameState.logs.map((log, i) => {
            const isError = log.includes('✗') || log.includes('Falha') || log.includes('incorreta');
            const isSuccess = log.includes('✓') || log.includes('sucesso') || log.includes('bem-sucedido');
            
            return (
              <div key={i} className={`log-entry text-[11px] flex gap-2 ${
                isError ? 'text-red-400' : isSuccess ? 'text-emerald-400' : 'text-cyan-100/70'
              }`}>
                <span className="opacity-30 shrink-0">[{i + 1}]</span>
                <span className="leading-relaxed">{log}</span>
              </div>
            );
          })}
          <div className="flex items-center gap-2 text-emerald-400/60 text-[11px]">
            <span className="opacity-30">[{gameState.logs.length + 1}]</span>
            <span>$ root@noc_system:~#</span>
            <span className="terminal-cursor" />
          </div>
          <div ref={logEndRef} />
        </div>
      </footer>

      {/* Modal Config */}
      <AnimatePresence>
        {editingDevice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="w-full max-w-sm bg-[#0f172a] border border-cyan-500/30 rounded-xl p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-bold text-cyan-400 uppercase">Interface: {editingDevice.name}</h3>
                <button onClick={() => setEditingDeviceId(null)}><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] text-slate-500 uppercase font-bold">Endereço IP</label>
                  <input id="ip-input" type="text" defaultValue={editingDevice.ip} className="w-full bg-black/40 border border-cyan-900/50 rounded-lg px-4 py-2 text-cyan-400 mt-1" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 uppercase font-bold">Máscara</label>
                  <input id="mask-input" type="text" defaultValue={editingDevice.mask} className="w-full bg-black/40 border border-cyan-900/50 rounded-lg px-4 py-2 text-cyan-400 mt-1" />
                </div>
                <button 
                  onClick={() => {
                    const ip = (document.getElementById('ip-input') as HTMLInputElement).value;
                    const mask = (document.getElementById('mask-input') as HTMLInputElement).value;
                    updateDeviceConfig(editingDevice.id, ip, mask);
                  }}
                  className="w-full bg-cyan-500 text-black font-bold py-3 rounded-lg mt-4"
                >
                  SALVAR
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Level Complete */}
      <AnimatePresence>
        {showLevelComplete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="glass-morphism neon-border-pulse max-w-lg w-full p-8 rounded-2xl shadow-2xl relative overflow-hidden"
            >
              {/* Background Glow */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/10 blur-3xl rounded-full" />
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-500/10 blur-3xl rounded-full" />

              <div className="relative z-10 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 mb-6">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                </div>
                
                <h2 className="text-2xl font-display font-bold text-emerald-400 tracking-widest mb-8 uppercase">
                  NETWORK SYNCHRONIZED
                </h2>

                <div className="space-y-6 text-left mb-10">
                  <div className="bg-black/40 border border-emerald-500/10 p-4 rounded-xl">
                    <h3 className="text-[10px] font-bold text-emerald-500/60 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Terminal size={12} /> O que você fez
                    </h3>
                    <p className="text-sm text-emerald-100/80 leading-relaxed font-mono">
                      {currentLevelData.summary}
                    </p>
                  </div>

                  <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-xl">
                    <h3 className="text-[10px] font-bold text-emerald-500/60 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Info size={12} /> Por que funcionou
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed italic">
                      "{currentLevelData.explanation}"
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={() => setShowLevelComplete(false)} 
                    className="flex-1 py-3 border border-emerald-500/20 text-emerald-500/60 font-bold rounded-xl hover:bg-emerald-500/5 transition-all uppercase tracking-widest text-xs"
                  >
                    Revisar
                  </button>
                  <button 
                    onClick={nextLevel} 
                    className="flex-[2] py-3 bg-emerald-500 text-black font-bold rounded-xl btn-glow transition-all uppercase tracking-widest text-xs shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                  >
                    Próximo Nível
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
