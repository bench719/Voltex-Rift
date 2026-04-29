/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Maximize, 
  ShieldAlert, 
  Gamepad2, 
  Home, 
  ExternalLink,
  BookOpen,
  Sword,
  Compass,
  Monitor,
  Zap,
  LayoutGrid
} from 'lucide-react';

interface Game {
  id: string;
  name: string;
  url: string;
  icon: React.ReactNode;
  description: string;
  category: 'Games' | 'Productivity' | 'Streaming';
}

const GAMES: Game[] = [
  { 
    id: 'duckmath', 
    name: 'Duck Math', 
    url: 'https://duckmath.org', 
    icon: <BookOpen className="w-5 h-5" />, 
    description: 'The ultimate hub for casual web games.',
    category: 'Games'
  },
  { 
    id: 'messcraft', 
    name: 'Messcraft', 
    url: 'https://mess.eu.org/web/', 
    icon: <Zap className="w-5 h-5" />, 
    description: 'Minecraft in your browser.',
    category: 'Games'
  },
  { 
    id: 'kick', 
    name: 'Kick.com', 
    url: 'https://kick.com', 
    icon: <Monitor className="w-5 h-5" />, 
    description: 'Live streaming platform.',
    category: 'Streaming'
  },
  { 
    id: '1v1', 
    name: '1v1.LOL', 
    url: 'https://1v1.lol', 
    icon: <Sword className="w-5 h-5" />, 
    description: 'Competitive build-and-shoot game.',
    category: 'Games'
  },
  { 
    id: 'slope', 
    name: 'Slope', 
    url: 'https://slopegame.io', 
    icon: <Compass className="w-5 h-5" />, 
    description: 'High-speed 3D avoids-obstacle game.',
    category: 'Games'
  },
  { 
    id: 'poki', 
    name: 'Poki Hub', 
    url: 'https://poki.com', 
    icon: <LayoutGrid className="w-5 h-5" />, 
    description: 'Large collection of web games.',
    category: 'Games'
  },
];

export default function App() {
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Panic Redirect: Press ~ to go to Classroom instantly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '`' || e.key === '~') {
        window.location.href = 'https://classroom.google.com';
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleFullScreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
      setIsFullScreen(true);
    } else {
      document.exitFullscreen();
      setIsFullScreen(false);
    }
  };

  return (
    <div className="flex h-screen bg-bg-dark text-gray-200 font-sans overflow-hidden">
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isSidebarCollapsed ? 64 : 240 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative flex flex-col bg-sidebar border-r border-border-dim h-full z-20"
      >
        <div className="p-5 border-b border-border-dim flex items-center justify-between min-h-[61px]">
          {!isSidebarCollapsed && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 font-bold tracking-widest text-[11px] text-white"
            >
              <span className="text-accent underline decoration-2 underline-offset-4 decoration-accent/30">CORE_RESOURCES</span>
            </motion.div>
          )}
          <button
            id="toggle-sidebar"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={`cursor-pointer text-accent hover:scale-110 transition-transform ${isSidebarCollapsed ? 'mx-auto' : ''}`}
          >
            {isSidebarCollapsed ? <LayoutGrid size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1 scrollbar-hide">
          {GAMES.map((game) => {
            const isActive = selectedGame?.id === game.id;
            return (
              <button
                id={`game-btn-${game.id}`}
                key={game.id}
                onClick={() => setSelectedGame(game)}
                className={`w-full group flex items-center gap-4 py-3 px-4 rounded-lg transition-all duration-300 relative ${
                  isActive 
                    ? 'bg-accent/10 text-accent border-l-2 border-accent' 
                    : 'text-gray-500 hover:bg-white/5 hover:text-accent hover:shadow-[0_0_15px_rgba(0,255,136,0.05)]'
                }`}
              >
                <div className={`min-w-[20px] flex justify-center ${isActive ? 'text-accent' : 'text-gray-600 group-hover:text-accent'}`}>
                  {game.icon}
                </div>
                {!isSidebarCollapsed && (
                  <div className="flex flex-col items-start overflow-hidden text-left flex-1">
                    <span className="font-semibold text-[13px] leading-tight truncate w-full">{game.name}</span>
                  </div>
                )}
                {!isSidebarCollapsed && isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse shadow-[0_0_8px_rgba(0,255,136,0.8)] shadow-accent" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-border-dim bg-black/40 text-[10px] space-y-1.5 tracking-wide text-gray-600">
          {!isSidebarCollapsed && (
            <>
              <div className="flex justify-between items-center text-red-500/80 mb-2 p-1.5 bg-red-500/5 border border-red-500/10 rounded">
                <span className="font-bold flex items-center gap-1.5 uppercase"><ShieldAlert size={10} /> Emergency</span>
                <span className="font-mono bg-red-500/20 px-1 rounded text-[9px]">"~"</span>
              </div>
              <div className="flex justify-between">
                <span>SESSION_ID</span>
                <span className="text-gray-400 font-mono italic">0x4F2A_01</span>
              </div>
              <div className="flex justify-between">
                <span>STATUS</span>
                <span className="text-accent/60 flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-accent" /> LOCAL_HOST
                </span>
              </div>
            </>
          )}
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative h-full">
        {/* Top Header */}
        <header className="h-[60px] bg-sidebar border-b border-border-dim flex items-center justify-between px-6 flex-shrink-0 z-10 shadow-xl">
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-3">
               <div className="text-[10px] font-bold text-gray-500 uppercase tracking-[3px] border-r border-border-dim pr-4 hidden md:block">
                 Stealth_V4.02
               </div>
               <span className="text-[12px] font-medium text-gray-400 uppercase tracking-widest bg-white/5 py-1 px-3 rounded border border-white/5">
                 {selectedGame ? selectedGame.name : 'Calculus_Data_Structures.proj'}
               </span>
             </div>
          </div>

          <div className="flex items-center gap-3">
            {selectedGame && (
              <button
                id="fullscreen-btn"
                onClick={toggleFullScreen}
                className="btn-fs bg-accent text-black px-4 py-1.5 rounded text-[11px] font-bold tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-[0_0_15px_rgba(0,255,136,0.3)]"
              >
                FULL_SCREEN
              </button>
            )}
            <button
               id="panic-redirect-btn"
               onClick={() => window.location.href = 'https://classroom.google.com'}
               className="px-4 py-1.5 border border-border-dim text-gray-400 hover:text-red-500 hover:border-red-500/30 rounded text-[11px] font-bold tracking-wider transition-all"
            >
              EXTERNAL_LINK
            </button>
          </div>
        </header>

        {/* Content / Iframe Container */}
        <div 
          ref={containerRef}
          className="flex-1 bg-black relative overflow-hidden"
        >
          {selectedGame ? (
            <iframe
              id="game-viewport"
              src={selectedGame.url}
              className="w-full h-full border-none shadow-[inset_0_0_50px_rgba(0,255,136,0.02)]"
              allowFullScreen
              allow="autoplay; fullscreen; keyboard"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[radial-gradient(circle_at_center,_#1a1a1a_0%,_#000_100%)]">
              <div className="text-[120px] font-black text-black select-none pointer-events-none mb-[-60px] opacity-20">
                HUB
              </div>
              <motion.div 
                animate={{ scale: [1, 1.05, 1], opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="w-24 h-24 bg-accent/5 rounded-full border border-accent/20 flex items-center justify-center mb-8 text-accent shadow-[0_0_40px_rgba(0,255,136,0.1)]"
              >
                <Zap size={48} className="fill-accent/20 shadow-accent" />
              </motion.div>
              <h2 className="text-4xl font-black mb-4 tracking-tighter text-white">TACTICAL_PORTAL</h2>
              <div className="flex items-center gap-3 mb-10">
                <div className="h-px w-8 bg-border-dim" />
                <span className="text-accent text-[11px] font-bold uppercase tracking-[4px]">Initializing_Secure_Env</span>
                <div className="h-px w-8 bg-border-dim" />
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg w-full">
                <div className="p-6 bg-card-dark rounded-xl border border-border-dim text-left group hover:border-accent/40 transition-colors">
                  <div className="text-accent mb-3 group-hover:animate-pulse"><Maximize size={24} /></div>
                  <h3 className="text-xs font-bold text-gray-300 mb-1 tracking-wider uppercase">Immersive_Display</h3>
                  <p className="text-[11px] text-gray-500 leading-relaxed italic">WebAssembly containers optimized for borderless interaction.</p>
                </div>
                <div className="p-6 bg-card-dark rounded-xl border border-border-dim text-left group hover:border-accent/40 transition-colors">
                  <div className="text-red-500/60 mb-3"><ShieldAlert size={24} /></div>
                  <h3 className="text-xs font-bold text-gray-300 mb-1 tracking-wider uppercase">Quick_Stealth</h3>
                  <p className="text-[11px] text-gray-500 leading-relaxed italic">Reactive intercept active. Double-tap tilde for emergency reload.</p>
                </div>
              </div>
            </div>
          )}
          
          <div className="absolute bottom-5 right-5 font-mono text-[9px] text-gray-800 pointer-events-none uppercase tracking-[2px] z-30">
            SECURE_CONNECTION: AES-256_ACTIVE // NO_LOGS
          </div>

          {isFullScreen && (
             <button
               onClick={toggleFullScreen}
               className="fixed top-6 left-1/2 -translate-x-1/2 z-50 p-2 px-4 bg-accent text-black rounded-full font-bold text-[10px] tracking-widest shadow-2xl hover:opacity-100 opacity-60 transition-opacity"
             >
                EXIT_EMERGENCY_MODE
             </button>
          )}
        </div>

        {/* Tactical Footer */}
        <footer className="h-7 bg-bg-dark border-t border-border-dim flex items-center justify-between px-5 text-[9px] font-bold text-gray-700 tracking-widest uppercase">
          <div className="flex gap-4">
            <span className="text-accent/40 italic">System_Ready</span>
            <span>Encryption: Active</span>
          </div>
          <span>Stay_Focused_On_Studies</span>
        </footer>
      </main>

      {/* Persistence Hint */}
      <AnimatePresence>
        {!selectedGame && (
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="fixed bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-4 px-6 py-2.5 bg-sidebar/80 backdrop-blur-2xl border border-accent/20 rounded-full text-[10px] font-bold tracking-[3px] text-accent/80 shadow-[0_0_30px_rgba(0,255,136,0.1)] pointer-events-none uppercase"
          >
            <Zap size={14} className="animate-pulse" />
            <span>Ready_For_Deployment</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
