import React, { useState, useEffect, useRef, useCallback } from 'react';
import { generateScene, generateImage } from './services/geminiService';
import { GameState, GameStatus, SceneData, Choice } from './types';
import { TypewriterText } from './components/TypewriterText';
import { Button, StatBadge, LoadingScreen } from './components/UIComponents';
import { Heart, Activity, DollarSign, Terminal, RotateCcw, Zap, ShieldAlert, Skull } from 'lucide-react';

export default function App() {
  const [status, setStatus] = useState<GameStatus>(GameStatus.START);
  const [scene, setScene] = useState<SceneData | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState('');
  const [textComplete, setTextComplete] = useState(false);
  
  const [gameState, setGameState] = useState<GameState>({
    health: 100,
    sanity: 100,
    credits: 0,
    inventory: [],
    turn: 0
  });

  // Keep track of narrative history for context
  const [history, setHistory] = useState<string[]>([]);
  
  // Refs for auto-scrolling
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [scene, textComplete]);

  const handleStartGame = useCallback(async () => {
    setStatus(GameStatus.LOADING);
    setLoadingText('INITIALIZING NEURAL LINK...');
    
    // Reset State
    setGameState({ health: 100, sanity: 100, credits: 0, inventory: [], turn: 0 });
    setHistory([]);
    setImageUrl(null);

    try {
      const initialScene = await generateScene([], null);
      setScene(initialScene);
      setHistory([initialScene.narrative]);
      setStatus(GameStatus.PLAYING);
      setTextComplete(false);
      
      // Generate image in background
      generateImage(initialScene.visualPrompt).then(url => {
        if(url) setImageUrl(url);
      });

    } catch (e) {
      console.error(e);
      setLoadingText('CONNECTION FAILED.');
    }
  }, []);

  const handleChoice = async (choice: Choice) => {
    if (!scene) return;

    setStatus(GameStatus.LOADING);
    setLoadingText(`EXECUTING: ${choice.text.toUpperCase()}...`);
    
    try {
      const nextScene = await generateScene(history, choice.text);
      
      // Update Stats
      if (nextScene.statUpdates) {
        setGameState(prev => ({
          ...prev,
          health: Math.max(0, Math.min(100, prev.health + (nextScene.statUpdates?.health || 0))),
          sanity: Math.max(0, Math.min(100, prev.sanity + (nextScene.statUpdates?.sanity || 0))),
          credits: prev.credits + (nextScene.statUpdates?.credits || 0)
        }));
      }

      // Update History
      setHistory(prev => [...prev, `Choice: ${choice.text}`, nextScene.narrative]);
      
      // Set New Scene
      setScene(nextScene);
      setTextComplete(false);
      setImageUrl(null); // Reset image while loading new one
      
      // Check Game Over
      if (nextScene.gameOver || gameState.health <= 0 || gameState.sanity <= 0) {
        setStatus(GameStatus.GAMEOVER);
      } else {
        setStatus(GameStatus.PLAYING);
      }

      // Generate new image
      generateImage(nextScene.visualPrompt).then(url => {
        if(url) setImageUrl(url);
      });

    } catch (e) {
      console.error(e);
    }
  };

  // --- RENDER HELPERS ---

  const renderContent = () => {
    if (status === GameStatus.START) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center space-y-8 animate-in fade-in duration-1000">
          <div className="relative">
            <div className="absolute inset-0 bg-green-500 blur-[100px] opacity-20 rounded-full"></div>
            <h1 className="relative text-6xl md:text-8xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-b from-white to-green-500 tracking-tighter">
              ECHOES<br/><span className="text-4xl md:text-6xl text-green-900/80 stroke-white">OF THE VOID</span>
            </h1>
          </div>
          <p className="max-w-md text-green-400/60 font-mono text-sm md:text-base">
            A procedural sci-fi horror adventure powered by Gemini.
            Every run is unique. Every choice matters.
          </p>
          <Button onClick={handleStartGame} className="min-w-[200px]">
            INITIALIZE SYSTEM
          </Button>
        </div>
      );
    }

    if (status === GameStatus.LOADING) {
      return <LoadingScreen text={loadingText} />;
    }

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
        
        {/* LEFT: Visuals & Stats */}
        <div className="lg:col-span-5 flex flex-col gap-6 h-full overflow-y-auto pr-2">
          
          {/* Image Viewport */}
          <div className="relative aspect-square w-full bg-black border border-green-900/50 rounded-lg overflow-hidden shadow-2xl group">
             {imageUrl ? (
               <>
                <img 
                  src={imageUrl} 
                  alt="Scene" 
                  className="w-full h-full object-cover opacity-80 transition-opacity duration-1000 group-hover:scale-105 group-hover:opacity-100 transition-transform"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
               </>
             ) : (
               <div className="flex items-center justify-center w-full h-full bg-slate-900">
                 <div className="w-full h-[2px] bg-green-500/30 animate-[scan_2s_linear_infinite]" />
                 <span className="absolute text-xs text-green-500/30 font-mono blink">RENDERING VISUAL DATA...</span>
               </div>
             )}
             
             {/* Scanline Overlay on Image */}
             <div className="absolute inset-0 pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
             <StatBadge 
               icon={<Heart className="w-5 h-5" />} 
               label="Integrity" 
               value={gameState.health} 
               color={gameState.health < 30 ? 'red' : 'green'} 
             />
             <StatBadge 
               icon={<Activity className="w-5 h-5" />} 
               label="Sanity" 
               value={gameState.sanity} 
               color={gameState.sanity < 30 ? 'purple' : 'blue'} 
             />
             <StatBadge 
               icon={<DollarSign className="w-5 h-5" />} 
               label="Credits" 
               value={gameState.credits} 
               color="yellow" 
             />
             <StatBadge 
               icon={<ShieldAlert className="w-5 h-5" />} 
               label="Threat Lvl" 
               value={gameState.turn + 1} 
               color="orange" 
             />
          </div>
        </div>

        {/* RIGHT: Terminal & Controls */}
        <div className="lg:col-span-7 flex flex-col h-full bg-black/50 border border-green-900/30 rounded-lg backdrop-blur-sm relative overflow-hidden">
          
          {/* Terminal Header */}
          <div className="flex items-center justify-between p-3 border-b border-green-900/30 bg-green-900/10">
            <div className="flex items-center gap-2 text-green-500 text-xs font-bold tracking-wider">
              <Terminal className="w-4 h-4" />
              <span>TERMINAL_OUTPUT // SCENE_{gameState.turn + 1}</span>
            </div>
            {scene?.title && (
               <span className="text-xs text-slate-500 uppercase">{scene.title}</span>
            )}
          </div>

          {/* Terminal Body */}
          <div className="flex-1 p-6 overflow-y-auto font-mono text-base md:text-lg leading-relaxed text-green-100/90 shadow-inner">
            {scene && (
              <div className="space-y-6">
                 <p className="text-green-500 text-sm mb-4 font-bold opacity-50">{`>> LOG ENTRY ${1024 + gameState.turn}`}</p>
                 <div className="min-h-[100px]">
                    <TypewriterText 
                      text={scene.narrative} 
                      speed={20} 
                      onComplete={() => setTextComplete(true)} 
                    />
                 </div>
              </div>
            )}
             {status === GameStatus.GAMEOVER && (
                <div className="mt-8 p-4 border border-red-500/50 bg-red-900/10 text-red-500 text-center animate-pulse">
                  <Skull className="w-12 h-12 mx-auto mb-2" />
                  <h2 className="text-2xl font-display font-bold">CRITICAL FAILURE</h2>
                  <p>SIGNAL LOST.</p>
                </div>
             )}
            <div ref={terminalEndRef} />
          </div>

          {/* Action Controls */}
          <div className="p-4 border-t border-green-900/30 bg-black/40">
             {status === GameStatus.GAMEOVER ? (
               <Button onClick={handleStartGame} className="w-full" variant="danger">
                 <RotateCcw className="w-4 h-4" /> REBOOT SYSTEM
               </Button>
             ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                 {scene?.choices.map((choice) => (
                   <Button 
                     key={choice.id} 
                     onClick={() => handleChoice(choice)}
                     disabled={!textComplete && status !== GameStatus.GAMEOVER} // Prevent clicking before reading
                     variant={choice.type === 'combat' ? 'danger' : 'primary'}
                     className="w-full text-left justify-start h-auto min-h-[60px] whitespace-normal"
                   >
                      <Zap className={`w-4 h-4 shrink-0 ${choice.type === 'combat' ? 'text-red-400' : 'text-green-400'}`} />
                      <span className="text-sm">{choice.text}</span>
                   </Button>
                 ))}
               </div>
             )}
          </div>

        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 scanlines overflow-hidden">
      <div className="max-w-7xl mx-auto h-[calc(100vh-4rem)] border border-green-900/20 rounded-2xl bg-slate-900/80 backdrop-blur-md p-6 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative glow-border">
        
        {/* Decorative corner markers */}
        <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-green-500/50" />
        <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-green-500/50" />
        <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-green-500/50" />
        <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-green-500/50" />

        {renderContent()}
      </div>
    </div>
  );
}