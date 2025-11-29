import React, { useState } from 'react';
import { PlayerStats, ShipId, WeaponId } from '../types';
import { ShoppingBag, Shield, Zap, Crosshair, Check, Lock } from 'lucide-react';

interface ShopProps {
  stats: PlayerStats;
  onUpdateStats: (newStats: PlayerStats) => void;
  onClose: () => void;
}

const SHIPS: { id: ShipId; name: string; price: number; desc: string; stats: string; color: string }[] = [
  { 
    id: 'interceptor', 
    name: 'Interceptor', 
    price: 0, 
    desc: 'Standard issue void fighter. Balanced speed and armor.',
    stats: 'HP: 100 | SPD: 100%',
    color: '#00ffff'
  },
  { 
    id: 'void_tank', 
    name: 'Void Tank', 
    price: 1500, 
    desc: 'Heavy plating reinforced with dark matter. Slower, but indestructible.',
    stats: 'HP: 180 | SPD: 70%',
    color: '#8b5cf6'
  },
  { 
    id: 'crimson_wing', 
    name: 'Crimson Wing', 
    price: 3000, 
    desc: 'Experimental racing chassis. Extremely fast with shielding trade-offs.',
    stats: 'HP: 70 | SPD: 140%',
    color: '#ef4444'
  }
];

const WEAPONS: { id: WeaponId; name: string; price: number; desc: string; stats: string; color: string }[] = [
  { 
    id: 'blaster', 
    name: 'Twin Blaster', 
    price: 0, 
    desc: 'Reliable dual-cannon energy output.',
    stats: 'DMG: Medium | Rate: Normal',
    color: '#00ffff'
  },
  { 
    id: 'scatter', 
    name: 'Star Shotgun', 
    price: 2000, 
    desc: 'Fires a spread of 3 projectiles. Excellent for crowd control.',
    stats: 'DMG: Low x3 | Rate: Slow',
    color: '#fbbf24'
  },
  { 
    id: 'beam', 
    name: 'Plasma Stream', 
    price: 4500, 
    desc: 'Rapid fire condensed plasma beam. Tears through single targets.',
    stats: 'DMG: High/sec | Rate: Fast',
    color: '#10b981'
  }
];

const Shop: React.FC<ShopProps> = ({ stats, onUpdateStats, onClose }) => {
  const [tab, setTab] = useState<'ships' | 'weapons'>('ships');

  const buyShip = (ship: typeof SHIPS[0]) => {
    if (stats.coins >= ship.price) {
      onUpdateStats({
        ...stats,
        coins: stats.coins - ship.price,
        ownedShips: [...stats.ownedShips, ship.id],
        equippedShip: ship.id
      });
    }
  };

  const equipShip = (id: ShipId) => {
    onUpdateStats({ ...stats, equippedShip: id });
  };

  const buyWeapon = (weapon: typeof WEAPONS[0]) => {
    if (stats.coins >= weapon.price) {
      onUpdateStats({
        ...stats,
        coins: stats.coins - weapon.price,
        ownedWeapons: [...stats.ownedWeapons, weapon.id],
        equippedWeapon: weapon.id
      });
    }
  };

  const equipWeapon = (id: WeaponId) => {
    onUpdateStats({ ...stats, equippedWeapon: id });
  };

  return (
    <div className="absolute inset-0 bg-slate-900 z-50 flex flex-col">
      {/* Header */}
      <div className="p-4 bg-slate-800 border-b border-slate-700 flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-2">
           <ShoppingBag className="text-cyan-400" />
           <h2 className="text-xl font-bold text-white tracking-widest">ARMORY</h2>
        </div>
        <div className="flex items-center gap-2 bg-black/40 px-3 py-1 rounded-full border border-yellow-500/30">
          <span className="text-yellow-400 font-bold">{stats.coins}</span>
          <span className="text-xs text-yellow-600">COINS</span>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-white font-bold px-2">CLOSE</button>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-800">
        <button 
          onClick={() => setTab('ships')}
          className={`flex-1 p-4 font-bold text-sm tracking-wider flex justify-center items-center gap-2 transition-colors ${tab === 'ships' ? 'bg-slate-700 text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-500 hover:bg-slate-750'}`}
        >
          <Shield size={16} /> SHIPS
        </button>
        <button 
          onClick={() => setTab('weapons')}
          className={`flex-1 p-4 font-bold text-sm tracking-wider flex justify-center items-center gap-2 transition-colors ${tab === 'weapons' ? 'bg-slate-700 text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-500 hover:bg-slate-750'}`}
        >
          <Crosshair size={16} /> WEAPONS
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === 'ships' ? SHIPS.map(ship => {
          const owned = stats.ownedShips.includes(ship.id);
          const equipped = stats.equippedShip === ship.id;
          
          return (
            <div key={ship.id} className={`relative bg-slate-800 rounded-xl p-4 border transition-all ${equipped ? 'border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.3)]' : 'border-slate-700'}`}>
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold text-white">{ship.name}</h3>
                {equipped && <span className="text-xs bg-cyan-500/20 text-cyan-300 px-2 py-1 rounded flex items-center gap-1"><Check size={12}/> ACTIVE</span>}
              </div>
              
              <div className="flex gap-4">
                {/* Visual Placeholder */}
                <div className="w-20 h-20 rounded-lg bg-black/50 border border-slate-600 flex items-center justify-center overflow-hidden relative">
                    {/* CSS Art approximation of ships */}
                    {ship.id === 'interceptor' && (
                        <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[20px] border-b-cyan-400 filter drop-shadow-[0_0_5px_cyan]"></div>
                    )}
                    {ship.id === 'void_tank' && (
                         <div className="w-12 h-12 bg-purple-600 rotate-45 border-4 border-purple-900 shadow-[0_0_10px_purple]"></div>
                    )}
                    {ship.id === 'crimson_wing' && (
                         <div className="relative">
                            <div className="absolute top-0 left-[-10px] w-2 h-10 bg-red-500 -skew-x-12"></div>
                            <div className="absolute top-[-5px] left-[-3px] w-2 h-12 bg-white"></div>
                            <div className="absolute top-0 left-[4px] w-2 h-10 bg-red-500 skew-x-12"></div>
                         </div>
                    )}
                </div>
                
                <div className="flex-1">
                  <p className="text-xs text-gray-400 mb-2">{ship.desc}</p>
                  <div className="text-xs font-mono text-cyan-600 bg-cyan-900/10 p-1 rounded inline-block mb-3 border border-cyan-900/30">
                    {ship.stats}
                  </div>
                  
                  <div className="flex justify-end">
                    {owned ? (
                      <button 
                        onClick={() => equipShip(ship.id)}
                        disabled={equipped}
                        className={`px-4 py-2 rounded-lg font-bold text-sm ${equipped ? 'bg-slate-700 text-gray-500' : 'bg-cyan-600 hover:bg-cyan-500 text-white'}`}
                      >
                        {equipped ? 'EQUIPPED' : 'EQUIP'}
                      </button>
                    ) : (
                      <button 
                        onClick={() => buyShip(ship)}
                        disabled={stats.coins < ship.price}
                        className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-1 ${stats.coins >= ship.price ? 'bg-yellow-600 hover:bg-yellow-500 text-white' : 'bg-slate-700 text-gray-500'}`}
                      >
                        {stats.coins < ship.price && <Lock size={12} />}
                        BUY {ship.price}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        }) : WEAPONS.map(weapon => {
            const owned = stats.ownedWeapons.includes(weapon.id);
            const equipped = stats.equippedWeapon === weapon.id;
            
            return (
              <div key={weapon.id} className={`relative bg-slate-800 rounded-xl p-4 border transition-all ${equipped ? 'border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 'border-slate-700'}`}>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-bold text-white">{weapon.name}</h3>
                  {equipped && <span className="text-xs bg-yellow-500/20 text-yellow-300 px-2 py-1 rounded flex items-center gap-1"><Check size={12}/> ACTIVE</span>}
                </div>
                
                <div className="flex gap-4">
                   <div className="w-20 h-20 rounded-lg bg-black/50 border border-slate-600 flex items-center justify-center">
                       {weapon.id === 'blaster' && <Zap className="text-cyan-400" />}
                       {weapon.id === 'scatter' && <div className="flex gap-1"><div className="w-2 h-2 bg-yellow-400 rounded-full"></div><div className="w-2 h-2 bg-yellow-400 rounded-full mt-2"></div><div className="w-2 h-2 bg-yellow-400 rounded-full"></div></div>}
                       {weapon.id === 'beam' && <div className="w-1 h-12 bg-green-400 shadow-[0_0_8px_lime]"></div>}
                   </div>
                   
                   <div className="flex-1">
                    <p className="text-xs text-gray-400 mb-2">{weapon.desc}</p>
                    <div className="text-xs font-mono text-yellow-600 bg-yellow-900/10 p-1 rounded inline-block mb-3 border border-yellow-900/30">
                        {weapon.stats}
                    </div>
                    
                    <div className="flex justify-end">
                        {owned ? (
                        <button 
                            onClick={() => equipWeapon(weapon.id)}
                            disabled={equipped}
                            className={`px-4 py-2 rounded-lg font-bold text-sm ${equipped ? 'bg-slate-700 text-gray-500' : 'bg-yellow-600 hover:bg-yellow-500 text-black'}`}
                        >
                            {equipped ? 'EQUIPPED' : 'EQUIP'}
                        </button>
                        ) : (
                        <button 
                            onClick={() => buyWeapon(weapon)}
                            disabled={stats.coins < weapon.price}
                            className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-1 ${stats.coins >= weapon.price ? 'bg-yellow-600 hover:bg-yellow-500 text-black' : 'bg-slate-700 text-gray-500'}`}
                        >
                             {stats.coins < weapon.price && <Lock size={12} />}
                            BUY {weapon.price}
                        </button>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            );
        })}
      </div>
    </div>
  );
};

export default Shop;