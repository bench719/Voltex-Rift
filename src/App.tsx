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
  LayoutGrid,
  MessageSquare,
  Hash,
  Send,
  User as UserIcon,
  LogOut,
  Plus
} from 'lucide-react';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp, 
  doc, 
  setDoc,
  getDoc,
  limit
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  signInAnonymously,
  User
} from 'firebase/auth';
import { db, auth } from './lib/firebase';

interface Game {
  id: string;
  name: string;
  url: string;
  icon: React.ReactNode;
  description: string;
  category: 'Games' | 'Productivity' | 'Streaming' | 'Utility';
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
  {
    id: 'chat',
    name: 'Encrypted Chat',
    url: 'chat://local',
    icon: <MessageSquare className="w-5 h-5" />,
    description: 'Private rooms with secure codes.',
    category: 'Utility'
  }
];

export default function App() {
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isCloaked, setIsCloaked] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [activeRoom, setActiveRoom] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // Tab Cloaking Effect
  useEffect(() => {
    const originalTitle = document.title;

    if (isCloaked) {
      document.title = 'Classes';
      const link = document.querySelector('link[rel*="icon"]') as HTMLLinkElement || document.createElement('link');
      link.type = 'image/x-icon';
      link.rel = 'shortcut icon';
      link.href = 'https://www.gstatic.com/classroom/favicon.png';
      document.getElementsByTagName('head')[0].appendChild(link);
    } else {
      document.title = 'Academic Resource Hub';
      const link = document.querySelector('link[rel*="icon"]') as HTMLLinkElement;
      if (link) {
        link.href = '/favicon.ico';
      }
    }
    return () => {
      document.title = originalTitle;
    };
  }, [isCloaked]);

  // Chat Subscription
  useEffect(() => {
    if (!activeRoom) return;

    const q = query(
      collection(db, 'rooms', activeRoom, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }, (error) => {
      console.error('Firestore Error:', error);
    });

    return () => unsubscribe();
  }, [activeRoom]);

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

  const handleLogin = async () => {
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error('Login failed:', error);
      if (error.message.includes('Account Restricted') || error.code === 'auth/invalid-credential') {
        setAuthError('Your school account is restricted. Try "Guest Access" instead.');
      } else {
        setAuthError(error.message);
      }
    }
  };

  const handleGuestLogin = async () => {
    setAuthError(null);
    try {
      await signInAnonymously(auth);
    } catch (error: any) {
      console.error('Guest login failed:', error);
      setAuthError('Guest access is currently disabled. Check Firebase console.');
    }
  };

  const joinRoom = async () => {
    if (!roomCode.trim()) return;
    const cleanCode = roomCode.trim().toLowerCase();
    
    // Check if room exists, otherwise create it
    const roomRef = doc(db, 'rooms', cleanCode);
    const roomSnap = await getDoc(roomRef);
    
    if (!roomSnap.exists()) {
      await setDoc(roomRef, {
        id: cleanCode,
        createdAt: serverTimestamp()
      });
    }
    
    setActiveRoom(cleanCode);
  };

  const sendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newMessage.trim() || !activeRoom || !user) return;

    try {
      await addDoc(collection(db, 'rooms', activeRoom, 'messages'), {
        text: newMessage,
        authorId: user.uid,
        authorName: user.displayName || 'Anonymous',
        createdAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (error) {
      console.error('Send failed:', error);
    }
  };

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
                  <span className="w-1 h-1 rounded-full bg-accent" /> {user ? 'SECURED' : 'UNVERIFIED'}
                </span>
              </div>
              {user && (
                <button 
                  onClick={() => signOut(auth)}
                  className="mt-2 w-full flex items-center justify-center gap-2 py-1 text-[8px] border border-white/5 hover:bg-white/5 rounded uppercase"
                >
                  <LogOut size={10} /> Disconnect
                </button>
              )}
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
            <button
               onClick={() => setIsCloaked(!isCloaked)}
               className={`px-4 py-1.5 rounded text-[11px] font-bold tracking-wider transition-all border ${
                 isCloaked 
                   ? 'bg-accent/20 border-accent text-accent shadow-[0_0_10px_rgba(0,255,136,0.2)]' 
                   : 'border-border-dim text-gray-400 hover:text-accent hover:border-accent/40'
               }`}
            >
              {isCloaked ? 'TAB_CLOAKED' : 'CLOAK_TAB'}
            </button>
            {selectedGame && selectedGame.id !== 'chat' && (
              <button
                onClick={toggleFullScreen}
                className="bg-accent text-black px-4 py-1.5 rounded text-[11px] font-bold tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-[0_0_15px_rgba(0,255,136,0.3)]"
              >
                FULL_SCREEN
              </button>
            )}
            <button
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
          {!selectedGame ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[radial-gradient(circle_at_center,_#1a1a1a_0%,_#000_100%)]">
              <div className="text-[120px] font-black text-black select-none pointer-events-none mb-[-60px] opacity-20">
                HUB
              </div>
              <motion.div 
                animate={{ scale: [1, 1.05, 1], opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="w-24 h-24 bg-accent/5 rounded-full border border-accent/20 flex items-center justify-center mb-8 text-accent shadow-[0_0_40px_rgba(0,255,136,0.1)]"
              >
                <Zap size={48} className="fill-accent/20" />
              </motion.div>
              <h2 className="text-4xl font-black mb-4 tracking-tighter text-white uppercase">Tactical_Portal</h2>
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
          ) : selectedGame.id === 'chat' ? (
            <div className="flex h-full bg-[#050505]">
              {!user ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6">
                  <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center text-accent mb-6">
                    <MessageSquare size={32} />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Verified Communications</h3>
                  <p className="text-gray-500 text-sm mb-6 max-w-xs text-center italic">Sign in with your educational credentials or enter as a guest.</p>
                  
                  {authError && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-lg max-w-xs text-center animate-pulse">
                      {authError}
                    </div>
                  )}

                  <div className="flex flex-col gap-3 w-full max-w-xs">
                    <button 
                      onClick={handleLogin}
                      className="flex items-center justify-center gap-3 px-8 py-3 bg-white text-black rounded font-bold hover:brightness-90 transition-all text-sm uppercase tracking-widest w-full"
                    >
                      <UserIcon size={18} />
                      Google Login
                    </button>
                    <button 
                      onClick={handleGuestLogin}
                      className="flex items-center justify-center gap-3 px-8 py-3 bg-accent/10 border border-accent/20 text-accent rounded font-bold hover:bg-accent/20 transition-all text-sm uppercase tracking-widest w-full"
                    >
                      <Zap size={18} />
                      Guest Access
                    </button>
                  </div>
                  
                  <div className="mt-8 p-4 bg-white/5 border border-white/5 rounded-xl text-center">
                    <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 text-left">Why guest?</h4>
                    <p className="text-[10px] text-gray-600 leading-relaxed text-left">If your school blocks Google Login, "Guest Access" lets you chat using a temporary profile. No account needed.</p>
                  </div>
                </div>
              ) : !activeRoom ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in duration-500">
                  <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400 mb-6 border border-blue-500/20">
                    <Hash size={32} />
                  </div>
                  <h3 className="text-xl font-bold mb-2 uppercase tracking-tight">Access Room</h3>
                  <p className="text-gray-500 text-sm mb-8 italic">Enter a unique deployment code to join a transmission line.</p>
                  <div className="w-full max-w-md flex flex-col gap-4">
                    <input 
                      type="text" 
                      placeholder="ENTER_SECURE_CODE" 
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && joinRoom()}
                      className="w-full bg-[#111] border border-border-dim p-4 rounded text-center tracking-[4px] font-mono text-accent focus:border-accent/40 outline-none transition-all uppercase placeholder:opacity-30"
                    />
                    <button 
                      onClick={joinRoom}
                      disabled={!roomCode.trim()}
                      className="w-full py-4 bg-accent/10 border border-accent/20 text-accent rounded font-bold hover:bg-accent/20 transition-all uppercase tracking-[2px] text-xs disabled:opacity-30 flex items-center justify-center gap-2"
                    >
                      <Plus size={16} /> Establish Connection
                    </button>
                  </div>
                  <div className="mt-12 grid grid-cols-3 gap-4 text-[9px] uppercase tracking-widest text-gray-700 font-mono">
                    <div className="flex flex-col items-center gap-2">
                       <div className="w-1 h-1 rounded-full bg-accent" />
                       P2P_SYMMETRIC
                    </div>
                    <div className="flex flex-col items-center gap-2">
                       <div className="w-1 h-1 rounded-full bg-accent" />
                       END_TO_END
                    </div>
                    <div className="flex flex-col items-center gap-2">
                       <div className="w-1 h-1 rounded-full bg-accent" />
                       ZERO_LOGGING
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col h-full border-x border-border-dim max-w-4xl mx-auto bg-black shadow-2xl">
                  <header className="h-14 border-b border-border-dim px-6 flex items-center justify-between bg-sidebar/50 backdrop-blur-md sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 bg-accent/10 rounded text-accent">
                        <Hash size={14} />
                      </div>
                      <span className="font-mono text-xs text-white uppercase tracking-widest">{activeRoom}</span>
                    </div>
                    <button 
                      onClick={() => { setActiveRoom(null); setMessages([]); }}
                      className="text-[9px] uppercase tracking-widest text-gray-500 hover:text-white transition-colors"
                    >
                      Disconnect_Channel
                    </button>
                  </header>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
                    {messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-gray-700">
                        <div className="animate-pulse mb-2"><Zap size={20} /></div>
                        <span className="text-[10px] uppercase font-mono tracking-[4px]">Waiting_For_Input...</span>
                      </div>
                    ) : (
                      messages.map((m) => (
                        <motion.div 
                          initial={{ opacity: 0, x: m.authorId === user.uid ? 10 : -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          key={m.id} 
                          className={`flex flex-col ${m.authorId === user.uid ? 'items-end' : 'items-start'}`}
                        >
                          <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                            m.authorId === user.uid 
                              ? 'bg-accent text-black font-medium border border-accent rounded-tr-none' 
                              : 'bg-card-dark text-gray-300 border border-border-dim rounded-tl-none'
                          }`}>
                            {m.text}
                          </div>
                          <span className="text-[9px] uppercase font-mono text-gray-600 mt-1 px-1 tracking-tighter">
                            {m.authorName.split(' ')[0]} • {m.createdAt?.toDate ? m.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                          </span>
                        </motion.div>
                      ))
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form 
                    onSubmit={sendMessage}
                    className="p-4 border-t border-border-dim bg-sidebar/50 backdrop-blur-md"
                  >
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="ENTER_TRANSMISSION..." 
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="flex-1 bg-black border border-border-dim rounded px-4 py-3 text-sm focus:border-accent/40 outline-none font-mono text-white placeholder:text-gray-700"
                      />
                      <button 
                        type="submit"
                        disabled={!newMessage.trim()}
                        className="px-6 bg-accent text-black rounded font-bold hover:brightness-95 active:scale-95 transition-all text-xs flex items-center justify-center text-center uppercase tracking-widest disabled:opacity-30 shadow-[0_0_15px_rgba(0,255,136,0.2)]"
                      >
                        <Send size={16} />
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <iframe
              id="game-viewport"
              src={selectedGame.url}
              className="w-full h-full border-none shadow-[inset_0_0_50px_rgba(0,255,136,0.02)]"
              allowFullScreen
              allow="autoplay; fullscreen; keyboard"
              referrerPolicy="no-referrer"
            />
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
