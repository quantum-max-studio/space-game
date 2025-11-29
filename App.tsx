import React, { useState, useEffect } from 'react';
import GameEngine from './components/GameEngine';
import Shop from './components/Shop';
import { GameState, PlayerStats } from './types';
import { Trophy, Play, Settings, Coins, ShieldAlert, SkipForward, ShoppingBag, Video } from 'lucide-react';

// Define the shape of the Android bridge interface
declare global {
  interface Window {
    Android?: {
      showRewardedAd: () => void;
    };
    onAdReward?: () => void;
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [stats, setStats] = useState<PlayerStats>({
    coins: 100,
    unlockedLevels: 1,
    currentLevel: 1,
    highScore: 0,
    ownedShips: ['interceptor'],
    equippedShip: 'interceptor',
    ownedWeapons: ['blaster'],
    equippedWeapon: 'blaster'
  });
  
  const [lastRunScore, setLastRunScore] = useState(0);

  // Load stats from local storage
  useEffect(() => {
    const saved = localStorage.getItem('voidRunnerStats_v2'); // New version key
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migration for old saves or partial data
      setStats({
          ...stats,
          ...parsed,
          // Ensure arrays exist if migrating from old save
          ownedShips: parsed.ownedShips || ['interceptor'],
          equippedShip: parsed.equippedShip || 'interceptor',
          ownedWeapons: parsed.ownedWeapons || ['blaster'],
          equippedWeapon: parsed.equippedWeapon || 'blaster'
      });
    }
  }, []);

  // Setup Global Ad Reward Callback for Native App Bridge
  useEffect(() => {
    window.onAdReward = () => {
      setStats(prev => ({ ...prev, coins: prev.coins + 100 }));
      // If we were in the ad state, go back to menu or previous context
      setGameState(current => {
          if (current === GameState.WATCHING_AD) return GameState.MENU;
          return current;
      });
      // Optionally show a toast or alert here
      // alert("Reward Received: +100 Coins!"); 
    };
  }, []);

  // Save stats
  useEffect(() => {
    localStorage.setItem('voidRunnerStats_v2', JSON.stringify(stats));
  }, [stats]);

  const startGame = (level: number) => {
    setStats(prev => ({ ...prev, currentLevel: level }));
    setGameState(GameState.PLAYING);
  };

  const handleLevelComplete = (score: number) => {
    const isNewLevel = stats.currentLevel === stats.unlockedLevels;
    setStats(prev => ({
      ...prev,
      coins: prev.coins + Math.floor(score / 10) + 50, // Bonus coins
      unlockedLevels: isNewLevel ? Math.min(prev.unlockedLevels + 1, 250) : prev.unlockedLevels,
      highScore: Math.max(prev.highScore, score)
    }));
    setLastRunScore(score);
    setGameState(GameState.LEVEL_COMPLETE);
  };

  const handleGameOver = (score: number) => {
    setLastRunScore(score);
    setStats(prev => ({
        ...prev,
        highScore: Math.max(prev.highScore, score)
    }));
    setGameState(GameState.GAME_OVER);
  };

  const handleCoinCollect = (amount: number) => {
    setStats(prev => ({ ...prev, coins: prev.coins + amount }));
  };

  const triggerAd = (onComplete?: () => void) => {
    setGameState(GameState.WATCHING_AD);
    
    // Check for Native Android Interface (AdMob)
    if (window.Android && window.Android.showRewardedAd) {
      window.Android.showRewardedAd();
      // The native code should call window.onAdReward() upon completion
    } else {
      // Browser Simulation
      setTimeout(() => {
          if (window.onAdReward) window.onAdReward();
          if (onComplete) onComplete();
      }, 3000);
    }
  };

  return (
    <div className="w-full h-screen bg-black text-white overflow-hidden flex justify-center">
      <div className="w-full max-w-md h-full relative shadow-2xl overflow-hidden bg-slate-900">
        
        {/* Main Menu */}
        {gameState === GameState.MENU && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 space-y-8 bg-[url('https://images.unsplash.com/photo-1506318137071-a8bcbf6755dd?q=80&w=1000&auto=format&fit=crop')] bg-cover bg-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
            
            <div className="relative z-10 text-center animate-pulse">
                <h1 className="text-5xl font-black bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent filter drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">
                    VOID<br/>RUNNER
                </h1>
                <p className="text-cyan-200 mt-2 tracking-widest text-sm">250 LEVELS OF CHAOS</p>
            </div>

            <div className="relative z-10 w-full space-y-3">
                <button 
                    onClick={() => setGameState(GameState.LEVEL_SELECT)}
                    className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 p-4 rounded-xl font-bold text-lg shadow-[0_0_20px_rgba(8,145,178,0.4)] hover:scale-105 transition-transform flex items-center justify-center gap-2"
                >
                    <Play fill="white" size={24} /> PLAY
                </button>
                
                <button 
                    onClick={() => setGameState(GameState.SHOP)}
                    className="w-full bg-slate-800/90 hover:bg-slate-700 p-4 rounded-xl font-bold text-lg border border-slate-600 hover:border-cyan-400 transition-colors flex items-center justify-center gap-2 group"
                >
                    <ShoppingBag className="text-yellow-400 group-hover:scale-110 transition-transform" /> 
                    <span>ARMORY</span>
                </button>

                <button 
                    onClick={() => triggerAd()}
                    className="w-full bg-slate-800/90 hover:bg-slate-700 p-4 rounded-xl font-bold text-lg border border-slate-600 hover:border-green-400 transition-colors flex items-center justify-center gap-2 group"
                >
                    <Video className="text-green-400 group-hover:scale-110 transition-transform" /> 
                    <span>FREE COINS (+100)</span>
                </button>

                <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="bg-slate-800/80 p-3 rounded-xl flex flex-col items-center border border-slate-700">
                        <Coins className="text-yellow-400 mb-1" />
                        <span className="text-2xl font-bold text-yellow-400">{stats.coins}</span>
                        <span className="text-xs text-slate-400">COINS</span>
                    </div>
                    <div className="bg-slate-800/80 p-3 rounded-xl flex flex-col items-center border border-slate-700">
                        <Trophy className="text-purple-400 mb-1" />
                        <span className="text-2xl font-bold text-purple-400">{stats.highScore}</span>
                        <span className="text-xs text-slate-400">HIGH SCORE</span>
                    </div>
                </div>
            </div>
            
            <div className="relative z-10 text-xs text-gray-500 absolute bottom-4">
                v1.2.0 • AdMob Ready
            </div>
          </div>
        )}

        {/* Shop */}
        {gameState === GameState.SHOP && (
            <Shop 
                stats={stats} 
                onUpdateStats={setStats} 
                onClose={() => setGameState(GameState.MENU)} 
            />
        )}

        {/* Level Select */}
        {gameState === GameState.LEVEL_SELECT && (
            <div className="absolute inset-0 flex flex-col bg-slate-900">
                <div className="p-4 bg-slate-800 flex justify-between items-center shadow-lg z-10">
                    <button onClick={() => setGameState(GameState.MENU)} className="text-gray-400 hover:text-white">← Back</button>
                    <h2 className="font-bold text-xl text-cyan-400">SELECT SECTOR</h2>
                    <div className="w-8"></div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 grid grid-cols-4 gap-3 content-start">
                    {Array.from({ length: 250 }).map((_, i) => {
                        const levelNum = i + 1;
                        const locked = levelNum > stats.unlockedLevels;
                        return (
                            <button
                                key={levelNum}
                                disabled={locked}
                                onClick={() => startGame(levelNum)}
                                className={`
                                    aspect-square rounded-lg flex items-center justify-center font-bold text-lg relative overflow-hidden
                                    ${locked 
                                        ? 'bg-slate-800 text-slate-600 border border-slate-700' 
                                        : 'bg-cyan-900/40 text-cyan-100 border border-cyan-500/50 hover:bg-cyan-800 hover:scale-105 transition-all shadow-[0_0_10px_rgba(8,145,178,0.2)]'
                                    }
                                    ${levelNum === stats.unlockedLevels ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-900 animate-pulse' : ''}
                                `}
                            >
                                {levelNum}
                                {locked && <div className="absolute inset-0 bg-black/50 flex items-center justify-center">🔒</div>}
                            </button>
                        );
                    })}
                </div>
            </div>
        )}

        {/* Game Loop */}
        {(gameState === GameState.PLAYING || gameState === GameState.PAUSED) && (
            <GameEngine 
                level={stats.currentLevel}
                shipType={stats.equippedShip}
                weaponType={stats.equippedWeapon}
                onGameOver={handleGameOver}
                onLevelComplete={handleLevelComplete}
                onCoinCollect={handleCoinCollect}
                onPause={() => setGameState(prev => prev === GameState.PLAYING ? GameState.PAUSED : GameState.PLAYING)}
                isPaused={gameState === GameState.PAUSED}
            />
        )}

        {/* Paused Modal */}
        {gameState === GameState.PAUSED && (
            <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6">
                <h2 className="text-4xl font-bold text-white tracking-widest">PAUSED</h2>
                <button onClick={() => setGameState(GameState.PLAYING)} className="bg-cyan-500 px-8 py-3 rounded-full font-bold text-black text-xl hover:bg-cyan-400 transition">RESUME</button>
                <button onClick={() => setGameState(GameState.MENU)} className="text-red-400 font-bold hover:text-red-300">QUIT MISSION</button>
            </div>
        )}

        {/* Game Over Modal */}
        {gameState === GameState.GAME_OVER && (
            <div className="absolute inset-0 z-50 bg-red-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
                <ShieldAlert size={64} className="text-red-300 mb-4 animate-bounce" />
                <h2 className="text-5xl font-black text-white mb-2 uppercase italic transform -skew-x-6">CRITICAL<br/>FAILURE</h2>
                <p className="text-red-200 text-lg mb-8">Ship Destroyed</p>
                
                <div className="bg-black/40 p-6 rounded-xl w-full mb-6 border border-red-500/30">
                    <div className="text-sm text-gray-400 uppercase tracking-widest mb-1">Score</div>
                    <div className="text-4xl font-mono text-white">{lastRunScore}</div>
                </div>

                <div className="space-y-3 w-full">
                    <button 
                        onClick={() => triggerAd(() => startGame(stats.currentLevel))}
                        className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg group relative overflow-hidden"
                    >
                         <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12"></div>
                        <Video size={20} fill="black"/> REVIVE (+100 COINS & REPLAY)
                    </button>
                    <button 
                        onClick={() => startGame(stats.currentLevel)}
                        className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl"
                    >
                        RETRY LEVEL
                    </button>
                    <button 
                        onClick={() => setGameState(GameState.MENU)}
                        className="w-full text-white/50 hover:text-white py-2"
                    >
                        RETURN TO BASE
                    </button>
                </div>
            </div>
        )}

        {/* Level Complete Modal */}
        {gameState === GameState.LEVEL_COMPLETE && (
            <div className="absolute inset-0 z-50 bg-cyan-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in slide-in-from-bottom duration-500">
                <div className="w-24 h-24 bg-gradient-to-tr from-yellow-300 to-yellow-600 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(250,204,21,0.6)] animate-pulse">
                    <Trophy size={48} className="text-white drop-shadow-lg" />
                </div>
                
                <h2 className="text-4xl font-black text-white mb-2">SECTOR CLEARED</h2>
                <p className="text-cyan-200 mb-8">Ready for hyperspace jump</p>

                <div className="grid grid-cols-2 gap-4 w-full mb-8">
                    <div className="bg-black/30 p-4 rounded-lg">
                        <div className="text-xs text-cyan-300 mb-1">SCORE</div>
                        <div className="text-2xl font-mono">{lastRunScore}</div>
                    </div>
                    <div className="bg-black/30 p-4 rounded-lg">
                        <div className="text-xs text-yellow-300 mb-1">COINS EARNED</div>
                        <div className="text-2xl font-mono text-yellow-400">+{Math.floor(lastRunScore/10) + 50}</div>
                    </div>
                </div>

                <button 
                    onClick={() => {
                        triggerAd(); // Earn extra coins before next level
                        // Note: In a real flow, we might wait for ad to finish. 
                        // Here we just trigger it parallel or before transition.
                        // Ideally, show "Double Coins" button.
                        startGame(Math.min(stats.currentLevel + 1, 250));
                    }}
                     className="w-full bg-yellow-500/20 hover:bg-yellow-500/40 border border-yellow-500/50 text-yellow-200 font-bold py-3 rounded-xl flex items-center justify-center gap-2 mb-3"
                >
                    <Video size={16} /> BONUS COINS + NEXT
                </button>

                <button 
                    onClick={() => startGame(Math.min(stats.currentLevel + 1, 250))}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg mb-3 hover:scale-105 transition-transform"
                >
                    <SkipForward size={24} /> NEXT SECTOR
                </button>
                
                 <button 
                    onClick={() => setGameState(GameState.MENU)}
                    className="w-full bg-slate-800 text-white font-bold py-3 rounded-xl"
                >
                    MENU
                </button>
            </div>
        )}

        {/* Ad Simulator / Bridge View */}
        {gameState === GameState.WATCHING_AD && (
            <div className="absolute inset-0 z-[100] bg-black flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 border-4 border-t-cyan-500 border-gray-800 rounded-full animate-spin mb-6"></div>
                <h3 className="text-xl font-bold mb-2">PROMOTIONAL CONTENT</h3>
                <p className="text-gray-400">Loading advertisement...</p>
                <div className="mt-8 text-xs text-gray-600 bg-gray-900 p-2 rounded">
                    Native Bridge: {window.Android ? 'Connected' : 'Disconnected (Browser Mode)'}
                </div>
            </div>
        )}

      </div>
    </div>
  );
}